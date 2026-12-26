import { LightningElement, api } from "lwc";
import { ShowToastEvent } from "lightning/platformShowToastEvent";
import fetchPage from "@salesforce/apex/ImageDownloaderController.fetchPage";
import fetchImagePart from "@salesforce/apex/ImageDownloaderController.fetchImagePart";
import allowSites from "@salesforce/apex/ImageDownloaderController.allowSites";
import {
  bytesFromBase64,
  fileNameOf,
  findImages,
  fullSizeUrlOf,
  imageTypeOf,
  normalizeUrl,
  sizeLabel,
  uniqueNames,
  withoutDuplicateSizes,
  zipParts
} from "c/imageDownloaderUtils";

const PARALLEL = 4;
const MAX_IMAGE_BYTES = 50 * 1024 * 1024;
// The number of Image_Site_* named credentials.
const MAX_SITES = 10;
const SIZES = [
  { value: 0, label: "All sizes" },
  { value: 300, label: "300 px and up" },
  { value: 1000, label: "1000 px and up" }
];

const hostOf = (url) => new URL(url).hostname;
const count = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
const messageOf = (error) =>
  error?.body?.message ?? error?.message ?? "Something went wrong.";

const readAsDataUrl = (blob) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });

/** The picture's own size in pixels; rejects when it cannot be shown. */
const measure = (src) =>
  new Promise((resolve, reject) => {
    const image = new Image();
    image.onload = () =>
      resolve({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => reject(new Error("Cannot show this image."));
    image.src = src;
  });

export default class ImageDownloader extends LightningElement {
  @api cardTitle = "Image Downloader";

  address = "";
  error;
  isReadingPage = false;
  isAllowing = false;
  /** The page's own site, when it is not allowed yet. */
  blockedPageSite;
  pageUrl;
  /** null until a page has been read. */
  items = null;
  minSize = 0;

  /** Changes with every search, so late answers to an old one are dropped. */
  run = 0;

  disconnectedCallback() {
    this.reset();
  }

  /* ------------------------------------------------------------- view */

  get isBusy() {
    return this.isReadingPage || this.isAllowing;
  }

  get findLabel() {
    return this.isReadingPage ? "Reading page…" : "Find images";
  }

  get allowLabel() {
    return this.isAllowing ? "Allowing…" : "Allow and continue";
  }

  get readyItems() {
    return (this.items ?? []).filter((i) => i.status === "ready");
  }

  /** Images smaller than the chosen size are hidden and never downloaded. */
  get visibleItems() {
    return this.readyItems.filter(
      (i) => !this.minSize || Math.max(i.width, i.height) >= this.minSize
    );
  }

  get selectedItems() {
    return this.visibleItems.filter((i) => i.selected);
  }

  get cards() {
    return this.visibleItems.map((i) => ({
      ...i,
      className: i.selected ? "tile tile_selected" : "tile",
      resolution: this.resolutionOf(i),
      details: `${i.type.extension.toUpperCase()} · ${sizeLabel(i.bytes.length)}`,
      selectLabel: `Select ${i.name}`
    }));
  }

  resolutionOf({ type, width, height }) {
    if (type.extension === "svg") {
      return "Vector (any size)";
    }
    return width ? `${width} × ${height} px` : "Size unknown";
  }

  get sizeOptions() {
    return SIZES.map((s) => ({
      ...s,
      pressed: String(s.value === this.minSize)
    }));
  }

  get waitingCount() {
    return (this.items ?? []).filter((i) => i.status === "waiting").length;
  }

  get isLoadingImages() {
    return this.waitingCount > 0;
  }

  get progressLabel() {
    const total = this.items.length;
    return `Checking images: ${total - this.waitingCount} of ${total}`;
  }

  get hasReady() {
    return this.readyItems.length > 0;
  }

  get nothingAtThisSize() {
    return this.hasReady && !this.visibleItems.length;
  }

  get hasNoImages() {
    return this.items?.length === 0;
  }

  get showIntro() {
    return !this.items && !this.isBusy && !this.blockedPageSite && !this.error;
  }

  get cannotReset() {
    return this.showIntro && !this.address;
  }

  get summary() {
    const bytes = this.selectedItems.reduce((n, i) => n + i.bytes.length, 0);
    const text = `${this.selectedItems.length} of ${count(this.visibleItems.length, "image")} selected`;
    return bytes ? `${text} · ${sizeLabel(bytes)}` : text;
  }

  get cannotDownload() {
    return !this.selectedItems.length;
  }

  get downloadLabel() {
    const n = this.selectedItems.length;
    return n > 1 ? `Download ${n} as ZIP` : "Download";
  }

  get failedItems() {
    return (this.items ?? []).filter((i) => i.status === "failed");
  }

  get hasFailed() {
    return this.failedItems.length > 0;
  }

  get failedTitle() {
    return `${count(this.failedItems.length, "image")} could not be read`;
  }

  /** Sites to ask for, those with the most images first. */
  get blockedSites() {
    if (this.blockedPageSite) {
      return [this.blockedPageSite];
    }
    if (this.isLoadingImages) {
      return [];
    }
    const counts = new Map();
    (this.items ?? [])
      .filter((i) => i.status === "blocked")
      .forEach((i) => counts.set(i.site, (counts.get(i.site) ?? 0) + 1));
    return [...counts.keys()]
      .sort((a, b) => counts.get(b) - counts.get(a))
      .slice(0, MAX_SITES);
  }

  get hasBlockedSites() {
    return this.blockedSites.length > 0;
  }

  get blockedMessage() {
    if (this.blockedPageSite) {
      return "Salesforce needs your permission to read this website:";
    }
    const blocked = this.items.filter((i) =>
      this.blockedSites.includes(i.site)
    ).length;
    return `${count(blocked, "more image")} can be read once you allow:`;
  }

  /* ---------------------------------------------------------- actions */

  handleAddress(event) {
    this.address = event.target.value;
  }

  handleSubmit(event) {
    event.preventDefault();
    this.findImages();
  }

  /** Back to the start; anything still loading is dropped. */
  handleReset() {
    this.reset();
    this.address = "";
    this.minSize = 0;
    this.template.querySelector('[data-id="address"]').focus();
  }

  async findImages() {
    this.reset();
    const url = normalizeUrl(this.address);
    if (!url) {
      this.error = "Enter a website address, such as https://example.com.";
      return;
    }
    const run = this.run;
    this.isReadingPage = true;
    try {
      const page = await fetchPage({ url });
      if (run !== this.run) {
        return;
      }
      if (page.blockedSite) {
        this.blockedPageSite = page.blockedSite;
        return;
      }
      this.pageUrl = page.url;
      const urls = page.isImage
        ? [page.url]
        : withoutDuplicateSizes(findImages(page.html ?? "", page.url));
      this.items = urls.map((u) => ({
        url: u,
        status: "waiting",
        selected: true
      }));
    } catch (e) {
      if (run === this.run) {
        this.error = messageOf(e);
      }
      return;
    } finally {
      if (run === this.run) {
        this.isReadingPage = false;
      }
    }
    await this.loadImages();
  }

  async handleAllow() {
    const sites = this.blockedSites;
    const run = this.run;
    this.error = undefined;
    this.isAllowing = true;
    try {
      await allowSites({ sites });
    } catch (e) {
      if (run === this.run) {
        this.error = messageOf(e);
      }
      return;
    } finally {
      if (run === this.run) {
        this.isAllowing = false;
      }
    }
    if (run !== this.run) {
      return;
    }
    if (this.blockedPageSite) {
      await this.findImages();
      return;
    }
    this.updateWhere((i) => i.status === "blocked" && sites.includes(i.site), {
      status: "waiting",
      site: undefined
    });
    await this.loadImages();
  }

  handleSize(event) {
    this.minSize = Number(event.currentTarget.dataset.size);
  }

  handleToggle(event) {
    this.update(event.target.dataset.url, { selected: event.target.checked });
  }

  handleSelectAll() {
    this.selectVisible(true);
  }

  handleClear() {
    this.selectVisible(false);
  }

  handleDownload() {
    const chosen = this.selectedItems;
    try {
      if (chosen.length === 1) {
        const [{ bytes, name }] = chosen;
        // Generic type: the browser must save the file, not open it.
        this.save([bytes], "application/octet-stream", name);
        return;
      }
      const names = uniqueNames(chosen.map((i) => i.name));
      const files = chosen.map((i, n) => ({ name: names[n], bytes: i.bytes }));
      this.save(
        zipParts(files),
        "application/zip",
        `${hostOf(this.pageUrl)}-images.zip`
      );
    } catch (e) {
      this.dispatchEvent(
        new ShowToastEvent({
          title: "Could not create the download",
          message: messageOf(e),
          variant: "error"
        })
      );
    }
  }

  /* ---------------------------------------------------------- loading */

  async loadImages() {
    const run = this.run;
    const queue = this.items
      .filter((i) => i.status === "waiting")
      .map((i) => i.url);
    const blocked = new Set();
    const worker = async () => {
      while (queue.length && run === this.run) {
        const url = queue.shift();
        const change = blocked.has(hostOf(url))
          ? { status: "blocked", site: hostOf(url) }
          : // Each worker handles one image at a time on purpose.
            // eslint-disable-next-line no-await-in-loop
            await this.loadBest(url);
        if (change.site) {
          blocked.add(change.site);
        }
        if (run === this.run) {
          this.update(url, change);
        } else if (change.preview) {
          URL.revokeObjectURL(change.preview);
        }
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
  }

  /** The full-size file when the address is a thumbnail's, else the image. */
  async loadBest(url) {
    const full = fullSizeUrlOf(url);
    if (full) {
      const change = await this.loadImage(full);
      if (change.status !== "failed") {
        return change;
      }
    }
    return this.loadImage(url);
  }

  /** What to change on the item: its content, a site to allow or a failure. */
  async loadImage(url) {
    try {
      const { blockedSite, bytes } = await this.fetchBytes(url);
      if (blockedSite) {
        return { status: "blocked", site: blockedSite };
      }
      const type = imageTypeOf(bytes);
      if (!type) {
        return { status: "failed", message: "Not a known image format." };
      }
      return {
        status: "ready",
        // Differs from the item's own address for a full-size file.
        link: url,
        bytes,
        type,
        name: fileNameOf(url, type.extension),
        ...(await this.preview(bytes, type))
      };
    } catch (e) {
      return { status: "failed", message: messageOf(e) };
    }
  }

  async fetchBytes(url) {
    const parts = [];
    let received = 0;
    let total;
    do {
      // Each part starts where the one before it ended.
      // eslint-disable-next-line no-await-in-loop
      const part = await fetchImagePart({ url, offset: received });
      if (part.blockedSite) {
        return { blockedSite: part.blockedSite };
      }
      const bytes = bytesFromBase64(part.base64Data ?? "");
      if (!bytes.length || (total && part.totalBytes !== total)) {
        throw new Error("The site sent an incomplete image.");
      }
      total = part.totalBytes;
      if (total > MAX_IMAGE_BYTES) {
        throw new Error(`Too large (${sizeLabel(total)}).`);
      }
      parts.push(bytes);
      received += bytes.length;
    } while (received < total);

    const all = new Uint8Array(received);
    let at = 0;
    parts.forEach((part) => {
      all.set(part, at);
      at += part.length;
    });
    return { bytes: all };
  }

  /**
   * An image the browser cannot show can still be downloaded, so a failure
   * here only leaves its size unknown.
   */
  async preview(bytes, type) {
    const blob = new Blob([bytes], { type: type.mime });
    // Lightning blocks SVG object URLs, so SVG goes straight to a data URL.
    if (type.extension !== "svg") {
      let preview;
      try {
        preview = URL.createObjectURL(blob);
        return { preview, ...(await measure(preview)) };
      } catch {
        if (preview) {
          URL.revokeObjectURL(preview);
        }
      }
    }
    try {
      const preview = await readAsDataUrl(blob);
      return { preview, ...(await measure(preview)) };
    } catch {
      return { preview: undefined, width: 0, height: 0 };
    }
  }

  /* ---------------------------------------------------------- helpers */

  updateWhere(matches, change) {
    this.items = this.items.map((i) => {
      return matches(i) ? { ...i, ...change } : i;
    });
  }

  update(url, change) {
    this.updateWhere((i) => i.url === url, change);
  }

  selectVisible(selected) {
    const urls = new Set(this.visibleItems.map((i) => i.url));
    this.updateWhere((i) => urls.has(i.url), { selected });
  }

  save(parts, type, name) {
    const url = URL.createObjectURL(new Blob(parts, { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    this.template.querySelector('[data-id="download-host"]').appendChild(link);
    link.click();
    link.remove();
    // Some browsers read the file after the click has returned.
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  }

  reset() {
    this.run += 1;
    this.readyItems
      .filter((i) => i.preview?.startsWith("blob:"))
      .forEach((i) => URL.revokeObjectURL(i.preview));
    this.items = null;
    this.pageUrl = undefined;
    this.blockedPageSite = undefined;
    this.error = undefined;
    this.isReadingPage = false;
    this.isAllowing = false;
  }
}
