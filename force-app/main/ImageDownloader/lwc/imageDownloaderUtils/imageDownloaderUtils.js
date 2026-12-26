/*
 * Finds the images in a page's HTML. The HTML is read as text and never
 * becomes part of this page, so nothing in it can run.
 */

const TAG = /<(\/?)([a-z][a-z0-9]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>/gi;
const ATTRIBUTE = /([^\s"'<>/=]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g;
const CSS_URL = /url\(\s*(?:"([^"]*)"|'([^']*)'|([^)"'\s]+))\s*\)/gi;
// Addresses can contain commas, so only a comma at the end separates.
const SRCSET_ITEM =
  /\s*([^\s,]\S*[^\s,]|[^\s,])(?:\s+([\d.]+)[wx])?[^,]*(?:,|$)/g;
const IMAGE_FILE = /\.(?:jpe?g|png|gif|webp|avif|svg|bmp|ico)(?:[?#]|$)/i;
const LAZY_SRC = ["data-src", "data-lazy-src", "data-original", "data-lazy"];
const LAZY_SRCSET = ["data-srcset", "data-lazy-srcset"];
const ENTITIES = { amp: "&", quot: '"', apos: "'", lt: "<", gt: ">" };

const decode = (text) =>
  text.replace(
    /&(?:#x([\da-f]+)|#(\d+)|([a-z]+));/gi,
    (all, hex, dec, name) => {
      if (name) {
        return ENTITIES[name.toLowerCase()] ?? all;
      }
      const code = hex ? parseInt(hex, 16) : Number(dec);
      return code <= 0x10ffff ? String.fromCodePoint(code) : all;
    }
  );

function attributesOf(text) {
  const attributes = {};
  for (const [, name, a, b, c] of text.matchAll(ATTRIBUTE)) {
    attributes[name.toLowerCase()] ??= decode(a ?? b ?? c).trim();
  }
  return attributes;
}

const cssUrls = (css) =>
  [...css.matchAll(CSS_URL)]
    .map(([, a, b, c]) => a ?? b ?? c)
    .filter((u) => !/\.(?:woff2?|ttf|otf|eot|css)(?:[?#]|$)/i.test(u));

const srcsetItems = (srcset) =>
  [...(srcset ?? "").matchAll(SRCSET_ITEM)].map(([, url, size]) => ({
    url,
    size: Number(size ?? 1)
  }));

/** Every version of one image that its tag offers. */
function versionsOf(attributes) {
  const versions = [];
  const add = (url, size) => url && versions.push({ url, size });
  add(attributes.src, 0);
  LAZY_SRC.forEach((name) => add(attributes[name], 0.5));
  ["srcset", ...LAZY_SRCSET].forEach((name) =>
    versions.push(...srcsetItems(attributes[name]))
  );
  return versions.filter((v) => !/^(?:data|blob|about):/i.test(v.url));
}

/** The largest; on a tie the later one, which is the most compatible format. */
const largest = (versions) =>
  versions.reduce((best, v) => (!best || v.size >= best.size ? v : best), null)
    ?.url;

/** Adds https:// when missing. Null when this is not a web address. */
export function normalizeUrl(input, base) {
  const text = (input ?? "").trim();
  if (!text) {
    return null;
  }
  try {
    const url =
      base || /^[a-z][a-z0-9+.-]*:/i.test(text)
        ? new URL(text, base)
        : new URL(`https://${text}`);
    if (url.protocol === "http:") {
      url.protocol = "https:";
    }
    if (url.protocol !== "https:" || !url.hostname.includes(".")) {
      return null;
    }
    url.hash = "";
    return url.href;
  } catch {
    return null;
  }
}

/** Addresses of the images on a page, in page order and without repeats. */
export function findImages(html, pageUrl) {
  const found = [];
  let base = pageUrl;
  let picture = null;

  let source = html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<script\b[\s\S]*?<\/script\s*>/gi, "");
  const styles = [];
  source = source.replace(
    /<style\b[^>]*>([\s\S]*?)<\/style\s*>/gi,
    (all, css) => {
      styles.push(css);
      return "";
    }
  );

  for (const [, closing, name, rest] of source.matchAll(TAG)) {
    const tag = name.toLowerCase();
    if (closing) {
      if (tag === "picture" && picture) {
        found.push(largest(picture));
        picture = null;
      }
      continue;
    }
    const a = attributesOf(rest);
    if (tag === "picture") {
      picture = [];
    } else if (tag === "base" && a.href) {
      base = normalizeUrl(a.href, pageUrl) ?? base;
    } else if (tag === "img") {
      if (picture) {
        picture.push(...versionsOf(a));
      } else {
        found.push(largest(versionsOf(a)));
      }
    } else if (tag === "source" && picture) {
      picture.push(...versionsOf(a));
    } else if (tag === "input" && a.type?.toLowerCase() === "image") {
      found.push(a.src);
    } else if (tag === "image") {
      found.push(a.href ?? a["xlink:href"]);
    } else if (tag === "video") {
      found.push(a.poster);
    } else if (tag === "a" && IMAGE_FILE.test(a.href ?? "")) {
      found.push(a.href);
    } else if (
      tag === "meta" &&
      /^(?:og:image(?::url|:secure_url)?|twitter:image(?::src)?)$/i.test(
        a.property ?? a.name ?? ""
      )
    ) {
      found.push(a.content);
    } else if (tag === "link") {
      if (/\b(?:icon|apple-touch-icon|image_src)\b/i.test(a.rel ?? "")) {
        found.push(a.href);
      } else if (a.as?.toLowerCase() === "image") {
        found.push(
          largest([{ url: a.href, size: 0 }, ...srcsetItems(a.imagesrcset)])
        );
      }
    }
    found.push(a["data-bg"], a["data-background-image"], a.background);
    if (a.style) {
      found.push(...cssUrls(a.style));
    }
  }
  if (picture) {
    found.push(largest(picture));
  }
  styles.forEach((css) => found.push(...cssUrls(css)));

  const urls = found
    .filter((url) => url && !/^(?:data|blob|about|#)/i.test(url))
    .map((url) => normalizeUrl(url, base))
    .filter(Boolean);
  return [...new Set(urls)];
}

// photo1t.jpg, photo-150x150.jpg, photo_thumb.jpg
const THUMBNAIL =
  /(?:(\d)t|-\d{2,4}x\d{2,4}|[-_](?:thumb|thumbnail|small))(\.(?:jpe?g|png|gif|webp|avif))$/i;

/**
 * Where the full-size file of a thumbnail usually is, or null when the name
 * does not look like a thumbnail's. It is a guess: the file may not exist.
 */
export function fullSizeUrlOf(url) {
  const full = new URL(url);
  const path = full.pathname.replace(THUMBNAIL, "$1$2");
  if (path === full.pathname) {
    return null;
  }
  full.pathname = path;
  return full.href;
}

/** Leaves out thumbnails whose full-size file is already represented. */
export function withoutDuplicateSizes(urls) {
  const listed = new Set(urls);
  const seen = new Set();
  return urls.filter((url) => {
    const full = fullSizeUrlOf(url);
    if (!full) {
      return true;
    }
    const isDuplicate = listed.has(full) || seen.has(full);
    seen.add(full);
    return !isDuplicate;
  });
}

/* ---------------------------------------------------------------- files */

const startsWith = (bytes, text, at = 0) =>
  [...text].every((char, i) => bytes[at + i] === char.charCodeAt(0));

/** The real format, read from the content: names and headers can be wrong. */
export function imageTypeOf(bytes) {
  const type = (extension, mime = `image/${extension}`) => ({
    extension,
    mime
  });
  if (startsWith(bytes, "\x89PNG")) {
    return type("png");
  }
  if (startsWith(bytes, "\xff\xd8\xff")) {
    return type("jpg", "image/jpeg");
  }
  if (startsWith(bytes, "GIF8")) {
    return type("gif");
  }
  if (startsWith(bytes, "RIFF") && startsWith(bytes, "WEBP", 8)) {
    return type("webp");
  }
  if (startsWith(bytes, "ftypavi", 4)) {
    return type("avif");
  }
  if (startsWith(bytes, "BM")) {
    return type("bmp");
  }
  if (startsWith(bytes, "\0\0\x01\0")) {
    return type("ico", "image/x-icon");
  }
  const start = String.fromCharCode(...bytes.subarray(0, 2000));
  if (/<svg[\s>]/i.test(start) && !/<html[\s>]/i.test(start)) {
    return type("svg", "image/svg+xml");
  }
  return null;
}

export function bytesFromBase64(text) {
  const binary = atob(text);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** A safe file name from the address, with the extension of the real format. */
export function fileNameOf(url, extension) {
  let name = new URL(url).pathname.split("/").filter(Boolean).pop() ?? "";
  try {
    name = decodeURIComponent(name);
  } catch {
    // Keep it encoded.
  }
  name = name
    .replace(/\.(?:jpe?g|png|gif|webp|avif|svg|bmp|ico)$/i, "")
    .replace(/[^\p{L}\p{N}._ -]+/gu, "_")
    .replace(/^[. ]+|[. ]+$/g, "")
    .slice(0, 80);
  return `${name || "image"}.${extension}`;
}

/** Repeated names become "photo (2).jpg"; letter case is ignored. */
export function uniqueNames(names) {
  const used = new Set();
  return names.map((name) => {
    const dot = name.lastIndexOf(".");
    let unique = name;
    for (let i = 2; used.has(unique.toLowerCase()); i++) {
      unique = `${name.slice(0, dot)} (${i})${name.slice(dot)}`;
    }
    used.add(unique.toLowerCase());
    return unique;
  });
}

export function sizeLabel(bytes) {
  return bytes < 1024 * 1024
    ? `${Math.max(1, Math.round(bytes / 1024))} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;
}

/* ------------------------------------------------------------------ zip */

const CRC_TABLE = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  return c;
});

function crc32(bytes) {
  let crc = 0xffffffff;
  for (let i = 0; i < bytes.length; i++) {
    crc = CRC_TABLE[(crc ^ bytes[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
}

function dosTime(date) {
  const time =
    (date.getHours() << 11) |
    (date.getMinutes() << 5) |
    (date.getSeconds() >> 1);
  const day =
    ((date.getFullYear() - 1980) << 9) |
    ((date.getMonth() + 1) << 5) |
    date.getDate();
  return [time, day];
}

/** Little-endian fields, each given as [size in bytes, value]. */
function record(fields) {
  const view = new DataView(
    new ArrayBuffer(fields.reduce((sum, [size]) => sum + size, 0))
  );
  let at = 0;
  for (const [size, value] of fields) {
    if (size === 2) {
      view.setUint16(at, value, true);
    } else {
      view.setUint32(at, value, true);
    }
    at += size;
  }
  return new Uint8Array(view.buffer);
}

/**
 * The parts of a ZIP file holding [{ name, bytes }]. Nothing is compressed,
 * because image formats already are.
 */
export function zipParts(files, date = new Date()) {
  const [time, day] = dosTime(date);
  const parts = [];
  const directory = [];
  let offset = 0;
  let directorySize = 0;

  for (const { name, bytes } of files) {
    const nameBytes = new TextEncoder().encode(name);
    // Version, UTF-8 names, stored, time, date, CRC, both sizes, name, extra.
    const shared = [
      [2, 20],
      [2, 0x0800],
      [2, 0],
      [2, time],
      [2, day],
      [4, crc32(bytes)],
      [4, bytes.length],
      [4, bytes.length],
      [2, nameBytes.length],
      [2, 0]
    ];
    const header = record([[4, 0x04034b50], ...shared]);
    const entry = record([
      [4, 0x02014b50],
      [2, 20],
      ...shared,
      [2, 0],
      [2, 0],
      [2, 0],
      [4, 0],
      [4, offset]
    ]);
    parts.push(header, nameBytes, bytes);
    directory.push(entry, nameBytes);
    offset += header.length + nameBytes.length + bytes.length;
    directorySize += entry.length + nameBytes.length;
  }

  const end = record([
    [4, 0x06054b50],
    [2, 0],
    [2, 0],
    [2, files.length],
    [2, files.length],
    [4, directorySize],
    [4, offset],
    [2, 0]
  ]);
  return [...parts, ...directory, end];
}
