import { createElement } from "lwc";
import MetalRateTracker from "c/metalRateTracker";
import MetalRateForm from "c/metalRateForm";
import getRates from "@salesforce/apex/MetalRateTrackerController.getRates";
import refresh from "@salesforce/apex/MetalRateTrackerController.refresh";

jest.mock(
  "@salesforce/apex/MetalRateTrackerController.getRates",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/MetalRateTrackerController.refresh",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the form has its own tests.
jest.mock(
  "c/metalRateForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const rate = (metal, rateDate, ratePerGram, isEstimated = true) => ({
  metal,
  rateDate,
  ratePerGram,
  isEstimated,
  fetchedAt: `${rateDate}T12:00:00.000Z`
});
const RATES = [
  rate("Gold", "2026-12-10", 12300),
  rate("Silver", "2026-12-25", 160),
  rate("Gold", "2026-12-25", 12600, false),
  rate("Gold", "2026-12-26", 12000),
  rate("Silver", "2026-12-26", 165),
  rate("Platinum", "2026-12-25", 4117)
];

const flush = () => jest.advanceTimersByTimeAsync(0);
const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

async function mount(props = {}) {
  const el = createElement("c-metal-rate-tracker", { is: MetalRateTracker });
  Object.assign(el, props);
  el.toasts = [];
  el.addEventListener("lightning__showtoast", (e) => el.toasts.push(e.detail));
  document.body.appendChild(el);
  await flush();
  return el;
}

async function click(el, selector) {
  $(el, selector).click();
  await flush();
}

describe("c-metal-rate-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers();
    getRates.mockResolvedValue(RATES);
  });

  afterEach(() => {
    document.body.replaceChildren();
    jest.useRealTimers();
    jest.resetAllMocks();
  });

  it("shows the latest rates, the change and each purity", async () => {
    const el = await mount();
    const card = $(el, '[data-card="Gold"]');
    expect(text(card.querySelector(".rate"))).toBe("₹12,000 per gram");
    expect(text(card.querySelector(".pill"))).toBe("Estimated");
    expect(text(card.querySelector(".change"))).toBe(
      "▼ ₹600 (−4.76%) since 25 Dec"
    );
    expect([...card.querySelectorAll("td")].map(text).slice(3, 6)).toEqual([
      "₹11,000",
      "₹88,000",
      "₹1,10,000"
    ]);
    expect(text($(el, '[data-card="Silver"]'))).toContain("₹1,65,000");
    // Platinum had no price on the 26th, so its card shows the 25th.
    expect(text($(el, '[data-card="Platinum"]'))).toContain("25 Dec 2026");
    expect(text($(el, '[data-id="updated"]'))).toMatch(
      /^Hyderabad · updated 26 Dec/
    );
  });

  it("shows the local rate widgets with their credit, unless hidden", async () => {
    const el = await mount({ placeName: "New Delhi" });
    expect($$(el, "iframe").map((f) => f.src)).toEqual([
      "https://metals.nebulaapi.com/embed/gold/new-delhi",
      "https://metals.nebulaapi.com/embed/silver/new-delhi"
    ]);
    const credit = $(el, '[data-local="silver"] p');
    expect(text(credit)).toMatch(/Silver rate in New Delhi\s*by Nebula Metals/);
    expect(credit.querySelector("a").href).toBe(
      "https://metals.nebulaapi.com/silver-rate/new-delhi"
    );
    el.hideLocalRates = true;
    await flush();
    expect($(el, "iframe")).toBeNull();
    expect($(el, '[data-card="Gold"]')).not.toBeNull();
  });

  it("filters the chart and table by period and metal", async () => {
    const el = await mount();
    expect($$(el, "[data-row]").map((r) => r.dataset.row)).toEqual([
      "2026-12-26",
      "2026-12-25",
      "2026-12-10"
    ]);
    expect($$(el, ".dot_actual")).toHaveLength(1);
    await click(el, '[data-range="7"]');
    expect($$(el, "[data-row]")).toHaveLength(2);
    // The change is still known although the day before is out of view.
    expect(text($$(el, "[data-row]")[1])).toContain("▲ ₹300");
    await click(el, '[data-metal="Silver"]');
    expect(text($(el, "[data-row]"))).toContain("₹165₹1,65,000");
    expect($(el, '[data-metal="Silver"]').ariaPressed).toBe("true");
    await click(el, '[data-metal="Platinum"]');
    expect(text($(el, "[data-row]"))).toContain("₹4,117₹41,170");
    expect($(el, ".panel").className).toContain("tone_platinum");
  });

  it("reads chart points with the pointer and the arrow keys", async () => {
    const el = await mount();
    const hit = $(el, ".chart__hit");
    $(el, ".chart__svg").getBoundingClientRect = () => ({
      left: 0,
      width: 160
    });
    const move = new CustomEvent("pointermove");
    move.clientX = 5;
    hit.dispatchEvent(move);
    await flush();
    expect(text($(el, ".tip"))).toContain("₹12,300");
    hit.dispatchEvent(new CustomEvent("pointerleave"));
    await flush();
    expect($(el, ".tip")).toBeNull();
    hit.dispatchEvent(new CustomEvent("focus"));
    hit.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" }));
    await flush();
    expect(text($(el, ".tip"))).toContain("₹12,60025 Dec 2026 · Actual");
  });

  it("refreshes and picks up history once it has loaded", async () => {
    getRates.mockResolvedValue([]);
    refresh.mockResolvedValue(true);
    const el = await mount();
    expect($(el, '[data-id="empty"]')).not.toBeNull();
    getRates.mockResolvedValue(RATES.slice(3, 5));
    await click(el, '[data-id="refresh"]');
    expect(el.toasts[0].variant).toBe("success");
    expect(text($(el, '[data-id="updated"]'))).toContain("loading earlier");
    expect($(el, ".note")).not.toBeNull();
    getRates.mockResolvedValue(RATES);
    await jest.advanceTimersByTimeAsync(10000);
    expect($$(el, "[data-row]")).toHaveLength(3);
    expect(text($(el, '[data-id="updated"]'))).not.toContain("loading");
    const calls = getRates.mock.calls.length;
    await jest.advanceTimersByTimeAsync(120000);
    expect(getRates).toHaveBeenCalledTimes(calls);
  });

  it("keeps the rates on screen when a refresh fails", async () => {
    refresh.mockRejectedValue({ body: { message: "Service down" } });
    const el = await mount();
    await click(el, '[data-id="refresh"]');
    expect(el.toasts[0]).toMatchObject({
      title: "Service down",
      variant: "error"
    });
    expect($(el, '[data-card="Gold"]')).not.toBeNull();
    expect($(el, '[data-id="refresh"]').disabled).toBe(false);
  });

  it("shows why the rates could not be read", async () => {
    getRates.mockRejectedValue({ body: { message: "No access" } });
    const el = await mount();
    expect(text($(el, ".alert"))).toBe("No access");
    expect($(el, '[data-id="empty"]')).toBeNull();
  });

  it("opens the form for a day and reloads only after a save", async () => {
    const el = await mount();
    MetalRateForm.open.mockResolvedValueOnce(undefined);
    await click(el, '[data-id="enter-actual"]');
    expect(getRates).toHaveBeenCalledTimes(1);
    MetalRateForm.open.mockResolvedValueOnce("Actual rate saved");
    await click(el, 'button[data-date="2026-12-25"]');
    expect(MetalRateForm.open).toHaveBeenLastCalledWith(
      expect.objectContaining({ metal: "Gold", rateDate: "2026-12-25" })
    );
    expect(getRates).toHaveBeenCalledTimes(2);
  });
});
