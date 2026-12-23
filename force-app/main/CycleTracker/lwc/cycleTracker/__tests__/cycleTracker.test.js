import { createElement } from "lwc";
import CycleTracker from "c/cycleTracker";
import getCycles from "@salesforce/apex/CycleTrackerController.getCycles";
import saveCycle from "@salesforce/apex/CycleTrackerController.saveCycle";
import deleteCycle from "@salesforce/apex/CycleTrackerController.deleteCycle";
import CycleEntryForm from "c/cycleEntryForm";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/CycleTrackerController.getCycles",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/CycleTrackerController.saveCycle",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/CycleTrackerController.deleteCycle",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the form has its own tests.
jest.mock(
  "c/cycleEntryForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

// Three periods 28 days apart, 5 days each. Today is 24 Dec 2026: cycle day 8.
const CYCLES = [
  {
    id: "a0C000000000003",
    startDate: "2026-12-17",
    endDate: "2026-12-21",
    flow: "Medium",
    notes: "Cramps on day 1"
  },
  { id: "a0C000000000002", startDate: "2026-11-19", endDate: "2026-11-23" },
  { id: "a0C000000000001", startDate: "2026-10-22", endDate: "2026-10-26" }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(props = {}) {
  const el = createElement("c-cycle-tracker", { is: CycleTracker });
  Object.assign(el, props);
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
const day = (el, iso) => $(el, `button[data-iso="${iso}"]`);

describe("c-cycle-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 24, 10, 0, 0)); // 24 Dec 2026
    getCycles.mockResolvedValue(CYCLES);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("shows today's cycle day, phase and countdowns", async () => {
    const el = await mount();
    expect(text($(el, '[data-id="cycle-day"]'))).toBe("8");
    expect(text($(el, '[data-id="phase-name"]'))).toBe("Follicular phase");
    expect($$(el, ".tile .count__value").map(text)).toEqual(["21", "7", "2"]);
    expect(text($(el, '[data-id="ovulation"] .tile__date'))).toBe(
      "~ Thu, 31 Dec"
    );
    expect(text($(el, '[data-id="fertile"] .tile__date'))).toBe(
      "26 Dec 2026 – 1 Jan 2027"
    );
    expect($$(el, ".seg")).toHaveLength(28);
    expect($(el, ".seg_today")).not.toBeNull();
  });

  it("works out the averages", async () => {
    const el = await mount();
    const value = (key) =>
      [".stat__num", ".stat__unit"]
        .map((c) => text($(el, `[data-id="${key}"] ${c}`)))
        .join(" ")
        .trim();
    expect(value("cycle")).toBe("28 days");
    expect(value("period")).toBe("5 days");
    expect(value("range")).toBe("28 days");
    expect(value("logged")).toBe("3");
  });

  it("highlights period, fertile and ovulation days on the calendar", async () => {
    const el = await mount();
    expect(text($(el, '[data-id="month"]'))).toBe("December 2026");
    expect(day(el, "2026-12-17").className).toContain("day_period");
    expect(day(el, "2026-12-17").className).not.toContain("day_predicted");
    expect(day(el, "2026-12-24").className).toContain("day_today");
    expect(day(el, "2026-12-27").className).toContain("day_fertile");
    expect(day(el, "2026-12-31").className).toContain("day_ovulation");
    expect($(el, ".day__star")).not.toBeNull();

    $(el, '[data-id="next"]').click();
    await flush();
    expect(text($(el, '[data-id="month"]'))).toBe("January 2027");
    expect(day(el, "2027-01-14").className).toContain("day_period");
    expect(day(el, "2027-01-14").className).toContain("day_predicted");
    expect(day(el, "2027-01-14").disabled).toBe(true);
  });

  it("lists the periods newest first", async () => {
    const el = await mount();
    expect($$(el, ".entry__range").map(text)).toEqual([
      "17 – 21 Dec",
      "19 – 23 Nov",
      "22 – 26 Oct"
    ]);
    const first = $(el, "li.entry");
    expect(text(first)).toContain("💧💧 Medium");
    expect(text(first)).toContain("Cramps on day 1");
    expect(text($$(el, "li.entry")[1])).toContain("Cycle 28 days");
  });

  it("follows an ongoing period and ends it today", async () => {
    getCycles.mockResolvedValue([
      { id: "a0C000000000004", startDate: "2026-12-22", endDate: null },
      ...CYCLES.slice(1)
    ]);
    saveCycle.mockResolvedValue({});
    const el = await mount();
    expect(text($(el, '[data-id="phase-name"]'))).toBe("Period · day 3");
    expect(text($(el, "li.entry .pill"))).toBe("Ongoing · day 3");

    $(el, '[data-id="end-today"]').click();
    await flush();
    expect(saveCycle).toHaveBeenCalledWith({
      cycle: {
        id: "a0C000000000004",
        startDate: "2026-12-22",
        endDate: "2026-12-24",
        flow: null,
        notes: null
      }
    });
    expect(getCycles).toHaveBeenCalledTimes(2);
  });

  it("says when a period is late", async () => {
    getCycles.mockResolvedValue(CYCLES.slice(1)); // last start 19 Nov
    const el = await mount();
    expect(text($(el, '[data-id="phase-name"]'))).toBe("Period 7 days late");
    expect(text($(el, '[data-id="banner"]'))).toContain("7 days late");
  });

  it("opens the form from a calendar day", async () => {
    CycleEntryForm.open.mockResolvedValue(undefined);
    const el = await mount();
    day(el, "2026-12-18").click();
    await flush();
    expect(CycleEntryForm.open).toHaveBeenLastCalledWith(
      expect.objectContaining({
        label: "Edit period",
        record: expect.objectContaining({ id: "a0C000000000003" }),
        avgCycle: 28
      })
    );
    day(el, "2026-12-10").click();
    await flush();
    expect(CycleEntryForm.open).toHaveBeenLastCalledWith(
      expect.objectContaining({
        label: "Log a period",
        record: undefined,
        defaultDate: "2026-12-10"
      })
    );
  });

  it("reloads after a save and deletes after confirming", async () => {
    CycleEntryForm.open.mockResolvedValue({ startDate: "2026-12-17" });
    LightningConfirm.open.mockResolvedValue(true);
    deleteCycle.mockResolvedValue();
    const el = await mount();

    $(el, '[data-id="add"]').click();
    await flush();
    expect(getCycles).toHaveBeenCalledTimes(2);

    $(el, 'button[data-action="delete"]').click();
    await flush();
    expect(deleteCycle).toHaveBeenCalledWith({ recordId: "a0C000000000003" });
    expect(getCycles).toHaveBeenCalledTimes(3);
  });

  it("invites the first log when there is nothing yet", async () => {
    getCycles.mockResolvedValue([]);
    const el = await mount();
    expect($(el, '[data-id="empty"]')).not.toBeNull();
    expect($(el, ".calendar")).toBeNull();
  });

  it("shows a readable error", async () => {
    getCycles.mockRejectedValue({ body: { message: "No access" } });
    const el = await mount();
    expect(text($(el, ".alert"))).toBe("No access");
  });
});
