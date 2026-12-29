import { createElement } from "lwc";
import ExchangeRateTracker from "c/exchangeRateTracker";
import getRates from "@salesforce/apex/ExchangeRateTrackerController.getRates";
import getMonthlyHistory from "@salesforce/apex/ExchangeRateTrackerController.getMonthlyHistory";
import refresh from "@salesforce/apex/ExchangeRateTrackerController.refresh";

jest.mock(
  "@salesforce/apex/ExchangeRateTrackerController.getRates",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExchangeRateTrackerController.getMonthlyHistory",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExchangeRateTrackerController.refresh",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const HOUR = 60 * 60 * 1000;
const rates = (hoursAgo = 1) =>
  [
    ["2026-10-01", 91],
    ["2026-12-24", 92.89],
    ["2026-12-28", 93.5],
    ["2026-12-29", 93.58]
  ].map(([rateDate, rate]) => ({
    rateDate,
    rate,
    fetchedAt: new Date(Date.now() - hoursAgo * HOUR).toISOString()
  }));

const flush = async () => {
  for (let i = 0; i < 8; i++) {
    // eslint-disable-next-line no-await-in-loop
    await Promise.resolve();
  }
};
const find = (el, selector) => el.shadowRoot.querySelector(selector);
const textOf = (el, id) => find(el, `[data-id="${id}"]`)?.textContent;
const press = (el, key) =>
  find(el, ".chart__hit").dispatchEvent(new KeyboardEvent("keydown", { key }));

async function type(el, side, value) {
  const input = find(el, `[data-side="${side}"]`);
  input.value = value;
  input.dispatchEvent(new CustomEvent("input"));
  await flush();
}

async function mount() {
  const el = createElement("c-exchange-rate-tracker", {
    is: ExchangeRateTracker
  });
  document.body.appendChild(el);
  await flush();
  return el;
}

describe("c-exchange-rate-tracker", () => {
  afterEach(() => {
    document.body.replaceChildren();
    jest.resetAllMocks();
  });

  it("shows the latest rate, its date and the change", async () => {
    getRates.mockResolvedValue(rates());
    const el = await mount();
    expect(textOf(el, "rate")).toBe("₹93.58");
    expect(textOf(el, "rate-date")).toBe("Rate for 29 Dec 2026");
    expect(textOf(el, "change")).toContain("▲ ₹0.08 (+0.09%)");
    expect(textOf(el, "change")).toContain("since 28 Dec");
    expect(refresh).not.toHaveBeenCalled();
  });

  it("refreshes by itself when there are no rates or they are old", async () => {
    getRates.mockResolvedValueOnce([]).mockResolvedValueOnce(rates(7));
    refresh.mockResolvedValue(rates());
    expect(textOf(await mount(), "rate")).toBe("₹93.58");
    await mount();
    expect(refresh).toHaveBeenCalledTimes(2);
  });

  it("keeps the saved rates when the refresh fails", async () => {
    getRates.mockResolvedValue(rates(7));
    refresh.mockRejectedValue({ body: { message: "Frankfurter is down" } });
    const el = await mount();
    expect(find(el, ".alert").textContent).toBe("Frankfurter is down");
    expect(textOf(el, "rate")).toBe("₹93.58");
  });

  it("explains what to do when there is nothing to show", async () => {
    getRates.mockResolvedValue([]);
    refresh.mockRejectedValue(new Error("Offline"));
    const el = await mount();
    expect(textOf(el, "empty")).toContain("No rates yet");
  });

  it("converts both ways", async () => {
    getRates.mockResolvedValue(rates());
    const el = await mount();
    expect(find(el, '[data-side="inr"]').value).toBe("93.58");
    await type(el, "usd", "1,000");
    expect(find(el, '[data-side="inr"]').value).toBe("93580.00");
    await type(el, "inr", "9358");
    expect(find(el, '[data-side="usd"]').value).toBe("100.00");
  });

  it("points out an amount it cannot read", async () => {
    getRates.mockResolvedValue(rates());
    const el = await mount();
    await type(el, "usd", "abc");
    expect(find(el, ".card__error").textContent).toContain("Enter an amount");
    expect(find(el, '[data-side="inr"]').value).toBe("");
    await type(el, "usd", "");
    expect(find(el, ".card__error").textContent).toBe("");
  });

  it("changes the period of the chart", async () => {
    getRates.mockResolvedValue(rates());
    const el = await mount();
    const start = () => find(el, ".chart__dates span").textContent;
    expect(start()).toBe("24 Dec 2026");
    find(el, '[data-range="90"]').click();
    await flush();
    expect(start()).toBe("1 Oct 2026");
    expect(find(el, '[data-range="90"]').getAttribute("aria-pressed")).toBe(
      "true"
    );
  });

  it("shows monthly averages since 1995, loaded once", async () => {
    getRates.mockResolvedValue(rates());
    getMonthlyHistory.mockResolvedValue([
      { rateDate: "1995-01-01", rate: 31.37 },
      { rateDate: "1995-02-01", rate: 31.38 },
      { rateDate: "2024-12-01", rate: 85 },
      { rateDate: "2026-12-01", rate: 92.54 }
    ]);
    const el = await mount();
    expect(getMonthlyHistory).not.toHaveBeenCalled();

    find(el, '[data-range="99999"]').click();
    await flush();
    const labels = () =>
      [...el.shadowRoot.querySelectorAll(".chart__dates span")].map(
        (s) => s.textContent
      );
    expect(labels()).toEqual(["Jan 1995", "29 Dec 2026"]);
    expect(textOf(el, "trend-note")).toContain("Monthly averages");
    press(el, "Home");
    press(el, "ArrowRight");
    await flush();
    expect(find(el, ".tip").textContent).toContain("Feb 1995 average");
    expect(find(el, ".tip").textContent).toContain("since Jan 1995");
    press(el, "End");
    await flush();
    expect(find(el, ".tip strong").textContent).toBe("₹93.58");

    find(el, '[data-range="1826"]').click();
    await flush();
    expect(labels()[0]).toBe("Dec 2024");
    expect(getMonthlyHistory).toHaveBeenCalledTimes(1);
  });

  it("goes back to one year when the earlier rates cannot be read", async () => {
    getRates.mockResolvedValue(rates());
    getMonthlyHistory.mockRejectedValue(new Error("Offline"));
    const el = await mount();
    const toast = jest.fn();
    el.addEventListener("lightning__showtoast", toast);
    find(el, '[data-range="3653"]').click();
    await Promise.resolve();
    expect(find(el, ".note").textContent).toBe("Loading earlier rates...");
    await flush();
    expect(toast).toHaveBeenCalledTimes(1);
    expect(find(el, '[data-range="365"]').getAttribute("aria-pressed")).toBe(
      "true"
    );
    expect(find(el, ".chart")).not.toBeNull();
  });

  it("reads each day with the arrow keys and the pointer", async () => {
    getRates.mockResolvedValue(rates());
    const el = await mount();
    press(el, "ArrowLeft");
    await flush();
    expect(find(el, ".tip strong").textContent).toBe("₹93.50");
    press(el, "Home");
    await flush();
    expect(find(el, ".tip strong").textContent).toBe("₹92.89");

    find(el, ".chart__svg").getBoundingClientRect = () => ({
      left: 0,
      width: 100
    });
    find(el, ".chart__hit").dispatchEvent(
      new MouseEvent("pointermove", { clientX: 99 })
    );
    await flush();
    expect(find(el, ".tip strong").textContent).toBe("₹93.58");
    find(el, ".chart__hit").dispatchEvent(new CustomEvent("pointerleave"));
    await flush();
    expect(find(el, ".tip")).toBeNull();
  });

  it("refreshes on request and reports the result", async () => {
    getRates.mockResolvedValue(rates());
    const el = await mount();
    const toasts = [];
    el.addEventListener("lightning__showtoast", (e) => toasts.push(e.detail));
    refresh.mockResolvedValueOnce(rates().slice(0, 3));
    find(el, '[data-id="refresh"]').click();
    await flush();
    expect(textOf(el, "rate")).toBe("₹93.50");
    refresh.mockRejectedValueOnce(new Error("Offline"));
    find(el, '[data-id="refresh"]').click();
    await flush();
    expect(toasts.map((t) => t.variant)).toEqual(["success", "error"]);
    expect(find(el, '[data-id="refresh"]').disabled).toBe(false);
  });
});
