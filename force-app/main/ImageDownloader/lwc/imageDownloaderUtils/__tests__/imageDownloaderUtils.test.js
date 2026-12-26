import { TextEncoder } from "util";
import {
  bytesFromBase64,
  fileNameOf,
  findImages,
  fullSizeUrlOf,
  imageTypeOf,
  normalizeUrl,
  uniqueNames,
  withoutDuplicateSizes,
  zipParts
} from "c/imageDownloaderUtils";

// Every browser has it; the Jest environment does not.
global.TextEncoder = TextEncoder;

const PAGE = "https://example.com/shop/item";
const find = (html) => findImages(html, PAGE);
const bytes = (text) => Uint8Array.from(text, (c) => c.charCodeAt(0));

describe("normalizeUrl", () => {
  it("adds https and rejects anything that is not a website", () => {
    expect(normalizeUrl(" example.com/a#top ")).toBe("https://example.com/a");
    expect(normalizeUrl("http://example.com")).toBe("https://example.com/");
    expect(normalizeUrl("")).toBeNull();
    expect(normalizeUrl("hello world")).toBeNull();
    expect(normalizeUrl("localhost")).toBeNull();
    expect(normalizeUrl("ftp://example.com")).toBeNull();
  });
});

describe("findImages", () => {
  it("resolves addresses against the page and drops repeats", () => {
    expect(
      find(`<img src="a.png"><IMG SRC='/b.png'><img src=//cdn.example.com/c.png>
        <img alt="a > b" src="a.png">`)
    ).toEqual([
      "https://example.com/shop/a.png",
      "https://example.com/b.png",
      "https://cdn.example.com/c.png"
    ]);
  });

  it("uses the base address and decodes entities", () => {
    expect(
      find('<base href="https://cdn.example.com/x/"><img src="a?w=1&amp;h=2">')
    ).toEqual(["https://cdn.example.com/x/a?w=1&h=2"]);
  });

  it("takes the largest version, with commas inside addresses", () => {
    expect(
      find(
        '<img src="s.jpg" srcset="/w_400,h_2/m.jpg 400w, /w_900,h_4/l.jpg 900w">'
      )
    ).toEqual(["https://example.com/w_900,h_4/l.jpg"]);
    expect(find('<img src="s.jpg" srcset="s.jpg, l.jpg 2x">')).toEqual([
      "https://example.com/shop/l.jpg"
    ]);
  });

  it("takes one image per picture, the most compatible on a tie", () => {
    expect(
      find(`<picture><source srcset="/a.avif 800w"><source srcset="/a.webp 800w">
        <img src="/s.jpg" srcset="/a.jpg 800w"></picture>`)
    ).toEqual(["https://example.com/a.jpg"]);
    expect(find('<picture><img src="/open.jpg">')).toEqual([
      "https://example.com/open.jpg"
    ]);
  });

  it("prefers the lazy address over a placeholder", () => {
    expect(
      find(
        '<img src="data:image/gif;base64,R0" data-src="/real.jpg"><img src="/blank.gif" data-src="/r2.jpg">'
      )
    ).toEqual(["https://example.com/real.jpg", "https://example.com/r2.jpg"]);
  });

  it("finds images outside img tags", () => {
    expect(
      find(`<meta property="og:image" content="/og.jpg">
        <link rel="shortcut icon" href="/f.ico"><link rel="stylesheet" href="/s.css">
        <style>@font-face{src:url(f.woff2)} .x{background:url("/css.png")}</style>
        <div style="background-image:url(&quot;/bg.png&quot;)"></div>
        <video poster="/poster.jpg"><source src="/movie.mp4"></video>
        <a href="/full.JPG?x=1">x</a><a href="/page">y</a>
        <svg><image xlink:href="/svg.png"/></svg>`).sort()
    ).toEqual(
      [
        "og.jpg",
        "f.ico",
        "css.png",
        "bg.png",
        "poster.jpg",
        "full.JPG?x=1",
        "svg.png"
      ]
        .map((n) => `https://example.com/${n}`)
        .sort()
    );
  });

  it("ignores comments and scripts", () => {
    expect(
      find('<!-- <img src="a.png"> --><script>"<img src=b.png>"</script>')
    ).toEqual([]);
  });
});

describe("thumbnails", () => {
  it("guesses the full-size address from the name", () => {
    const full = (name) => fullSizeUrlOf(`https://e.com/x/${name}`)?.slice(16);
    expect(full("event1t.jpg?v=2")).toBe("event1.jpg?v=2");
    expect(full("pic-300x200.png")).toBe("pic.png");
    expect(full("pic_thumb.webp")).toBe("pic.webp");
    expect(full("cat.jpg")).toBeUndefined();
    expect(full("1920x1080.jpg")).toBeUndefined();
  });

  it("lists each picture once", () => {
    const urls = ["a-150x150.jpg", "a.jpg", "b-150x150.jpg", "b-300x300.jpg"];
    expect(
      withoutDuplicateSizes(urls.map((n) => `https://e.com/${n}`))
    ).toEqual(["https://e.com/a.jpg", "https://e.com/b-150x150.jpg"]);
  });
});

describe("files", () => {
  it("recognises formats from the content", () => {
    const type = (text) => imageTypeOf(bytes(text))?.extension;
    expect(type("\x89PNG\r\n")).toBe("png");
    expect(type("\xff\xd8\xff\xe0")).toBe("jpg");
    expect(type("RIFF1234WEBP")).toBe("webp");
    expect(type("\0\0\0 ftypavif")).toBe("avif");
    expect(type('<?xml version="1.0"?><svg xmlns="x">')).toBe("svg");
    expect(type("<html><svg></svg></html>")).toBeUndefined();
    expect(type("")).toBeUndefined();
  });

  it("makes safe and unique names", () => {
    expect(fileNameOf("https://e.com/a/My%20pic.png?x=1", "webp")).toBe(
      "My pic.webp"
    );
    expect(fileNameOf("https://e.com/..%2F..%2Fx", "png")).toBe("_.._x.png");
    expect(fileNameOf("https://e.com/", "png")).toBe("image.png");
    expect(uniqueNames(["a.png", "A.png", "a.png"])).toEqual([
      "a.png",
      "A (2).png",
      "a (3).png"
    ]);
  });

  it("decodes base64", () => {
    expect([...bytesFromBase64("AP8=")]).toEqual([0, 255]);
  });

  it("builds a ZIP with the right checksum and offsets", () => {
    const zip = zipParts([
      { name: "a.png", bytes: bytes("123456789") },
      { name: "é.png", bytes: bytes("x") }
    ]).flatMap((part) => [...part]);
    const view = new DataView(Uint8Array.from(zip).buffer);
    // The standard CRC-32 check value.
    expect(view.getUint32(14, true)).toBe(0xcbf43926);
    const end = zip.length - 22;
    expect(view.getUint32(end, true)).toBe(0x06054b50);
    expect(view.getUint16(end + 10, true)).toBe(2);
    const directory = view.getUint32(end + 16, true);
    expect(view.getUint32(directory, true)).toBe(0x02014b50);
    expect(directory + view.getUint32(end + 12, true)).toBe(end);
    // The second entry points at the second file's header.
    const second = view.getUint32(directory + 46 + 5 + 42, true);
    expect(view.getUint32(second, true)).toBe(0x04034b50);
  });
});
