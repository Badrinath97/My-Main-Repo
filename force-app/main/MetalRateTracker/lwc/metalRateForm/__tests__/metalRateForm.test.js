import { createElement } from "lwc";
import MetalRateForm from "c/metalRateForm";
import saveActual from "@salesforce/apex/MetalRateTrackerController.saveActual";

jest.mock(
  "@salesforce/apex/MetalRateTrackerController.saveActual",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);

const RATES = [
  {
    metal: "Gold",
    rateDate: "2026-12-25",
    spotPerGram: 10000,
    ratePerGram: 11700,
    isEstimated: true
  },
  {
    metal: "Silver",
    rateDate: "2026-12-25",
    spotPerGram: 100,
    actualPerGram: 130,
    ratePerGram: 130,
    isEstimated: false
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const $ = (el, s) => el.shadowRoot.querySelector(s);

async function mount(props = {}) {
  const el = createElement("c-metal-rate-form", { is: MetalRateForm });
  Object.assign(el, { rates: RATES, rateDate: "2026-12-25" }, props);
  el.closed = jest.fn();
  el.addEventListener("close", (e) => el.closed(e.detail));
  document.body.appendChild(el);
  await flush();
  return el;
}

async function set(el, field, value, type = "input") {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  input.dispatchEvent(new CustomEvent(type));
  await flush();
}

async function submit(el) {
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));
  await flush();
}

describe("c-metal-rate-form", () => {
  afterEach(() => {
    document.body.replaceChildren();
    jest.clearAllMocks();
  });

  it("saves the rate for the chosen day", async () => {
    saveActual.mockResolvedValue();
    const el = await mount();
    expect($(el, '[data-id="hint"]').textContent).toContain(
      "estimated ₹11,700"
    );
    expect($(el, '[data-id="remove"]')).toBeNull();
    await set(el, "ratePerGram", "12,000");
    expect($(el, '[data-id="hint"]').textContent).toContain("+20%");
    await submit(el);
    expect(saveActual).toHaveBeenCalledWith({
      metal: "Gold",
      rateDate: "2026-12-25",
      ratePerGram: 12000
    });
    expect(el.closed).toHaveBeenCalledWith("Actual rate saved");
  });

  it("does not save without a valid rate or date", async () => {
    const el = await mount();
    await submit(el);
    expect($(el, '[data-id="problem"]').textContent).toContain("as a number");
    await set(el, "rateDate", "2999-01-01", "change");
    expect($(el, '[data-id="problem"]').textContent).toContain("future");
    expect(saveActual).not.toHaveBeenCalled();
  });

  it("shows and removes a saved actual rate when the metal changes", async () => {
    saveActual.mockResolvedValue();
    const el = await mount();
    await set(el, "metal", "Silver", "change");
    expect($(el, '[data-field="ratePerGram"]').value).toBe("130");
    $(el, '[data-id="remove"]').click();
    await flush();
    expect(saveActual).toHaveBeenCalledWith({
      metal: "Silver",
      rateDate: "2026-12-25",
      ratePerGram: null
    });
    expect(el.closed).toHaveBeenCalledWith("Actual rate removed");
  });

  it("stays open and shows why a save failed", async () => {
    saveActual.mockRejectedValue({ body: { message: "Too far" } });
    const el = await mount();
    await set(el, "ratePerGram", "120000");
    await submit(el);
    expect($(el, ".alert").textContent).toBe("Too far");
    expect(el.closed).not.toHaveBeenCalled();
    expect($(el, '[data-id="save"]').disabled).toBe(false);
  });
});
