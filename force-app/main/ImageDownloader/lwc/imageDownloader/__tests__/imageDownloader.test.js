import { TextEncoder } from "util";
import { createElement } from "lwc";
import ImageDownloader from "c/imageDownloader";
import fetchPage from "@salesforce/apex/ImageDownloaderController.fetchPage";
import fetchImagePart from "@salesforce/apex/ImageDownloaderController.fetchImagePart";
import allowSites from "@salesforce/apex/ImageDownloaderController.allowSites";

jest.mock(
  "@salesforce/apex/ImageDownloaderController.fetchPage",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ImageDownloaderController.fetchImagePart",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ImageDownloaderController.allowSites",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

// Every browser has it; the Jest environment does not.
global.TextEncoder = TextEncoder;

const PNG = "\x89PNG";
const part = (text, totalBytes = text.length) => ({
  base64Data: btoa(text),
  totalBytes
});
const page = (...names) => ({
  url: "https://example.com/",
  isImage: false,
  html: names.map((n) => `<img src="${n}">`).join("")
});

const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
const flush = async () => {
  for (let i = 0; i < 60; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};

async function search(address = "example.com") {
  const el = createElement("c-image-downloader", { is: ImageDownloader });
  document.body.appendChild(el);
  const input = $(el, '[data-id="address"]');
  input.value = address;
  input.dispatchEvent(new CustomEvent("input"));
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));
  await flush();
  return el;
}

async function click(el, selector) {
  $(el, selector).click();
  await flush();
}

describe("c-image-downloader", () => {
  const RealImage = global.Image;
  let widths;
  let saved;

  beforeEach(() => {
    jest.useFakeTimers();
    widths = [];
    saved = [];
    global.Image = class {
      set src(value) {
        this.naturalWidth = widths.shift() ?? 800;
        this.naturalHeight = 600;
        Promise.resolve().then(() => this.onload());
      }
    };
    URL.createObjectURL = jest.fn((blob) => `blob:${blob.type}`);
    URL.revokeObjectURL = jest.fn();
    jest
      .spyOn(HTMLAnchorElement.prototype, "click")
      .mockImplementation(function save() {
        saved.push([this.download, this.href]);
      });
    fetchImagePart.mockImplementation(async () => part(PNG));
  });

  afterEach(() => {
    document.body.replaceChildren();
    global.Image = RealImage;
    jest.useRealTimers();
    jest.restoreAllMocks();
    jest.resetAllMocks();
  });

  it("lists images with their native resolution, all selected", async () => {
    fetchPage.mockResolvedValue(page("a.png", "b.png"));
    const el = await search();
    expect(fetchPage).toHaveBeenCalledWith({ url: "https://example.com/" });
    expect($$(el, ".tile__resolution").map(text)).toEqual([
      "800 × 600 px",
      "800 × 600 px"
    ]);
    expect(text($(el, '[data-id="summary"]'))).toContain(
      "2 of 2 images selected"
    );
    expect($(el, '[data-id="progress"]')).toBeNull();
  });

  it("downloads only the selected images", async () => {
    fetchPage.mockResolvedValue(page("a.png", "b.png", "c.png"));
    const el = await search();
    await click(el, '[data-id="download"]');
    await click(el, ".tile__check");
    expect(text($(el, '[data-id="download"]'))).toBe("Download 2 as ZIP");
    await click(el, '[data-id="clear"]');
    expect($(el, '[data-id="download"]').disabled).toBe(true);
    $$(el, ".tile__check")[1].click();
    await flush();
    await click(el, '[data-id="download"]');
    expect(saved).toEqual([
      ["example.com-images.zip", "blob:application/zip"],
      ["b.png", "blob:application/octet-stream"]
    ]);
  });

  it("leaves out images below the chosen size", async () => {
    widths = [1600, 32];
    fetchPage.mockResolvedValue(page("a.png", "b.png"));
    const el = await search();
    await click(el, '[data-size="1000"]');
    expect($$(el, ".tile")).toHaveLength(1);
    expect(text($(el, '[data-id="summary"]'))).toContain(
      "1 of 1 image selected"
    );
  });

  it("asks before reading a new website, then continues", async () => {
    fetchPage
      .mockResolvedValueOnce({ blockedSite: "example.com" })
      .mockResolvedValue(page("a.png"));
    allowSites.mockResolvedValue();
    const el = await search();
    expect(allowSites).not.toHaveBeenCalled();
    expect(text($(el, ".sites"))).toBe("example.com");
    await click(el, '[data-id="allow"]');
    expect(allowSites).toHaveBeenCalledWith({ sites: ["example.com"] });
    expect($$(el, ".tile")).toHaveLength(1);
  });

  it("asks once for image sites and keeps what is already loaded", async () => {
    let allowed = false;
    fetchPage.mockResolvedValue(
      page("a.png", "https://cdn.net/b.png", "https://cdn.net/c.png")
    );
    fetchImagePart.mockImplementation(async ({ url }) => {
      const isBlocked = !allowed && url.includes("cdn.net");
      return isBlocked ? { blockedSite: "cdn.net" } : part(PNG);
    });
    allowSites.mockImplementation(async () => {
      allowed = true;
    });
    const el = await search();
    expect($$(el, ".tile")).toHaveLength(1);
    expect(text($(el, '[data-id="blocked"]'))).toContain("2 more images");
    await click(el, '[data-id="allow"]');
    expect(allowSites).toHaveBeenCalledWith({ sites: ["cdn.net"] });
    expect($$(el, ".tile")).toHaveLength(3);
    expect($(el, '[data-id="blocked"]')).toBeNull();
  });

  it("joins an image that comes in parts", async () => {
    fetchPage.mockResolvedValue(page("a.png"));
    fetchImagePart
      .mockResolvedValueOnce(part("\x89P", 4))
      .mockResolvedValueOnce(part("NG", 4));
    const el = await search();
    expect(fetchImagePart.mock.calls.map(([p]) => p.offset)).toEqual([0, 2]);
    expect($$(el, ".tile")).toHaveLength(1);
  });

  it("prefers the full-size file and falls back to the thumbnail", async () => {
    fetchPage.mockResolvedValue(page("a1t.jpg", "b2t.jpg"));
    fetchImagePart.mockImplementation(async ({ url }) => {
      if (url.endsWith("/b2.jpg")) {
        throw new Error("status 404");
      }
      return part(PNG);
    });
    const el = await search();
    expect($$(el, ".tile__name").map((a) => a.href)).toEqual([
      "https://example.com/a1.jpg",
      "https://example.com/b2t.jpg"
    ]);
    expect($(el, '[data-id="failed"]')).toBeNull();
  });

  it("resets to the start and stops loading", async () => {
    const answers = [];
    fetchPage.mockResolvedValue(
      page("a.png", "b.png", "c.png", "d.png", "e.png", "f.png")
    );
    fetchImagePart.mockImplementation(
      () => new Promise((resolve) => answers.push(resolve))
    );
    const el = await search();
    expect($(el, '[data-id="progress"]')).not.toBeNull();
    await click(el, '[data-id="reset"]');
    answers.forEach((answer) => answer(part(PNG)));
    await flush();

    // Four were under way; the other two are never requested.
    expect(fetchImagePart).toHaveBeenCalledTimes(4);
    expect($(el, '[data-id="intro"]')).not.toBeNull();
    expect($$(el, ".tile")).toHaveLength(0);
    expect($(el, '[data-id="address"]').value).toBe("");
    expect($(el, '[data-id="reset"]').disabled).toBe(true);
  });

  it("resets while a website is being allowed", async () => {
    let finish;
    fetchPage.mockResolvedValue({ blockedSite: "example.com" });
    allowSites.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    const el = await search();
    await click(el, '[data-id="allow"]');
    await click(el, '[data-id="reset"]');
    finish();
    await flush();
    expect(fetchPage).toHaveBeenCalledTimes(1);
    expect($(el, '[data-id="intro"]')).not.toBeNull();
  });

  it("lists images that could not be read", async () => {
    fetchPage.mockResolvedValue(page("a.png", "b.png"));
    fetchImagePart
      .mockRejectedValueOnce({ body: { message: "status 403" } })
      .mockResolvedValueOnce(part("<html>"));
    const el = await search();
    const failed = text($(el, '[data-id="failed"]'));
    expect(failed).toContain("2 images could not be read");
    expect(failed).toContain("status 403");
    expect(failed).toContain("Not a known image format.");
  });

  it("explains bad addresses, failures and pages without images", async () => {
    let el = await search("hello");
    expect(text($(el, '[data-id="error"]'))).toContain("Enter a website");
    expect(fetchPage).not.toHaveBeenCalled();

    fetchPage.mockRejectedValueOnce({ body: { message: "Refused" } });
    el = await search();
    expect(text($(el, '[data-id="error"]'))).toBe("Refused");

    fetchPage.mockResolvedValueOnce(page());
    el = await search();
    expect($(el, '[data-id="empty"]')).not.toBeNull();
  });
});
