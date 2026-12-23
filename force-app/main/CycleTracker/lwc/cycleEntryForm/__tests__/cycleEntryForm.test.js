import { createElement } from "lwc";
import CycleEntryForm from "c/cycleEntryForm";
import saveCycle from "@salesforce/apex/CycleTrackerController.saveCycle";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/CycleTrackerController.saveCycle",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const PERIODS = [
  { id: "a0C000000000001", startDate: "2026-11-19", endDate: "2026-11-23" }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(props = {}) {
  const el = createElement("c-cycle-entry-form", { is: CycleEntryForm });
  Object.assign(el, { periods: PERIODS, avgCycle: 28, ...props });
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

async function setField(el, field, value) {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  input.dispatchEvent(
    new CustomEvent(input.type === "date" ? "change" : "input")
  );
  await flush();
}

async function submit(el) {
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));
  await flush();
}

describe("c-cycle-entry-form", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 24, 10, 0, 0)); // 24 Dec 2026
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("starts a new period today, still going on, with the estimates", async () => {
    const el = await mount();
    expect($(el, '[data-field="startDate"]').value).toBe("2026-12-24");
    expect($(el, '[data-id="still-on"]').checked).toBe(true);
    expect($(el, '[data-field="endDate"]').disabled).toBe(true);
    expect(text($(el, '[data-id="ovulation"]'))).toBe("~ 7 Jan");
    expect(text($(el, '[data-id="fertile"]'))).toBe("2 – 8 Jan");
  });

  it("logs a finished period with flow and notes", async () => {
    saveCycle.mockResolvedValue({ id: "new" });
    const el = await mount({ defaultDate: "2026-12-17" });
    $(el, '[data-id="still-on"]').click();
    await flush();
    // Unticking suggests a typical 5-day period.
    expect($(el, '[data-field="endDate"]').value).toBe("2026-12-21");
    await setField(el, "endDate", "2026-12-22");
    $(el, 'button[data-value="Heavy"]').click();
    await setField(el, "notes", "  Headache ");
    expect(text($(el, ".preview__title"))).toBe("6 days · 17 – 22 Dec");

    await submit(el);
    expect(saveCycle).toHaveBeenCalledWith({
      cycle: {
        id: null,
        startDate: "2026-12-17",
        endDate: "2026-12-22",
        flow: "Heavy",
        notes: "Headache"
      }
    });
  });

  it("blocks bad dates and overlaps before saving", async () => {
    const el = await mount({ defaultDate: "2026-12-10" });
    $(el, '[data-id="still-on"]').click();
    await flush();
    await setField(el, "endDate", "2026-12-08");
    expect(text($(el, '[data-id="problem"]'))).toBe(
      "The end date cannot be before the start date."
    );
    await setField(el, "startDate", "2026-11-22");
    await setField(el, "endDate", "2026-11-25");
    expect(text($(el, '[data-id="problem"]'))).toBe(
      "This overlaps the period you logged for 19 – 23 Nov."
    );
    await submit(el);
    expect(saveCycle).not.toHaveBeenCalled();
  });

  it("edits an existing period without clashing with itself", async () => {
    saveCycle.mockResolvedValue({ id: PERIODS[0].id });
    const el = await mount({ record: PERIODS[0] });
    expect($(el, '[data-id="still-on"]').checked).toBe(false);
    await setField(el, "endDate", "2026-11-24");
    await submit(el);
    expect(saveCycle).toHaveBeenCalledWith({
      cycle: expect.objectContaining({
        id: PERIODS[0].id,
        endDate: "2026-11-24"
      })
    });
  });

  it("shows a server error", async () => {
    saveCycle.mockRejectedValue({ body: { message: "Server says no" } });
    const el = await mount();
    await submit(el);
    expect(text($(el, ".alert"))).toBe("Server says no");
  });
});
