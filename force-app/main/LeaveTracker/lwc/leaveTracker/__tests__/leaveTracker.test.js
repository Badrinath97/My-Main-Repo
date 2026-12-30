import { createElement } from "lwc";
import LeaveTracker from "c/leaveTracker";
import getLeaves from "@salesforce/apex/LeaveTrackerController.getLeaves";
import LeaveEntryForm from "c/leaveEntryForm";
import LeaveInfoModal from "c/leaveInfoModal";
import LeaveDetailModal from "c/leaveDetailModal";

jest.mock(
  "@salesforce/apex/LeaveTrackerController.getLeaves",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the form has its own tests.
jest.mock(
  "c/leaveEntryForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/leaveInfoModal",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/leaveDetailModal",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const LEAVES = [
  {
    id: "a0L000000000001",
    leaveType: "Privilege",
    startDate: "2026-05-04",
    endDate: "2026-05-08",
    days: 5,
    notes: "Trip home"
  },
  {
    id: "a0L000000000002",
    leaveType: "General",
    startDate: "2027-01-12",
    endDate: "2027-01-12",
    days: 1
  },
  {
    id: "a0L000000000003",
    leaveType: "Planned",
    startDate: "2025-03-03",
    endDate: "2025-03-05",
    days: 3
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(props = {}) {
  const el = createElement("c-leave-tracker", { is: LeaveTracker });
  Object.assign(el, props);
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
const stat = (el, key) => text($(el, `[data-stat="${key}"] .stat__value`));
const balance = (el, type) =>
  text($(el, `[data-type="${type}"] [data-id="balance-value"]`));

describe("c-leave-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 24, 10, 0, 0)); // 24 Dec 2026
    getLeaves.mockResolvedValue(LEAVES);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("lists every leave year since 2023 and opens on the current one", async () => {
    const el = await mount();
    expect($$(el, ".year__label").map(text)).toEqual([
      "2023",
      "2024",
      "2025",
      "2026 (Jan–Mar)",
      "FY 2026–27"
    ]);
    expect(text($(el, '[data-id="year-title"]'))).toBe("FY 2026–27");
    expect(text($(el, '[data-id="year-status"]'))).toBe(
      "97 days left in this leave year"
    );
  });

  it("works out the balances of the current year from the policy", async () => {
    const el = await mount();
    expect(stat(el, "credited")).toBe("26");
    expect(stat(el, "taken")).toBe("5");
    expect(stat(el, "booked")).toBe("1");
    expect(stat(el, "available")).toBe("20");
    expect(balance(el, "General")).toBe("9");
    expect(balance(el, "Privilege")).toBe("10");
    expect(balance(el, "My Day")).toBe("1");
    expect($$(el, ".credit__status").map(text)).toEqual([
      "Credited",
      "Credited",
      "If unused"
    ]);
    expect($$(el, "button.leave")).toHaveLength(2);
    expect(text($(el, '[data-id="count"]'))).toBe("2 leaves · 6 days");
  });

  it("shows what lapsed in an ended year", async () => {
    const el = await mount();
    $$(el, "button.year")[2].click(); // 2025
    await flush();
    expect(text($(el, '[data-id="year-title"]'))).toBe("2025");
    expect(stat(el, "lapsed")).toBe("15");
    expect(balance(el, "Planned")).toBe("9");
    expect(balance(el, "Sick")).toBe("6");
    expect($$(el, ".credit")).toHaveLength(4);
  });

  it("filters the leaves by type and search", async () => {
    const el = await mount();
    const general = $$(el, ".chip").find((c) => text(c).startsWith("General"));
    general.click();
    await flush();
    expect($$(el, "button.leave")).toHaveLength(1);
    general.click();
    await flush();

    const search = $(el, '[data-id="search"]');
    search.value = "trip";
    search.dispatchEvent(new CustomEvent("input"));
    await flush();
    expect($$(el, "button.leave")).toHaveLength(1);
    expect(text($(el, '[data-id="count"]'))).toBe("1 of 2 leaves · 5 days");
  });

  it("opens Policies and Leave rules in a modal over the page", async () => {
    const el = await mount();
    $(el, '[data-id="policies"]').click();
    expect(LeaveInfoModal.open).toHaveBeenLastCalledWith({
      size: "medium",
      label: "Leave policies",
      view: "policies",
      today: "2026-12-24"
    });
    $(el, '[data-id="rules"]').click();
    expect(LeaveInfoModal.open).toHaveBeenLastCalledWith(
      expect.objectContaining({ label: "Leave rules", view: "rules" })
    );
  });

  it("opens the form for a new leave on today, and on the year start for a past year", async () => {
    LeaveEntryForm.open.mockResolvedValue(undefined);
    const el = await mount();
    $(el, '[data-id="add"]').click();
    expect(LeaveEntryForm.open).toHaveBeenLastCalledWith(
      expect.objectContaining({ defaultDate: "2026-12-24", leaves: LEAVES })
    );
    $$(el, "button.year")[0].click(); // 2023
    await flush();
    $(el, '[data-id="add"]').click();
    expect(LeaveEntryForm.open).toHaveBeenLastCalledWith(
      expect.objectContaining({ defaultDate: "2023-01-01" })
    );
  });

  it("opens a leave's details when its card is clicked, then edits it", async () => {
    LeaveDetailModal.open.mockResolvedValue({ action: "edit" });
    LeaveEntryForm.open.mockResolvedValue(undefined);
    const el = await mount();
    expect($(el, '[data-action="menu"]')).toBeNull();
    $(el, 'button.leave[data-id="a0L000000000001"]').click();
    await flush();
    expect(LeaveDetailModal.open).toHaveBeenCalledWith(
      expect.objectContaining({
        size: "small",
        record: LEAVES[0],
        today: "2026-12-24"
      })
    );
    expect(LeaveEntryForm.open).toHaveBeenCalledWith(
      expect.objectContaining({ record: LEAVES[0], label: "Edit leave" })
    );
  });

  it("reloads after a leave is deleted from its details", async () => {
    LeaveDetailModal.open.mockResolvedValue({ action: "deleted" });
    const el = await mount();
    $(el, 'button.leave[data-id="a0L000000000002"]').click();
    await flush();
    await flush();
    expect(getLeaves).toHaveBeenCalledTimes(2);
    expect(LeaveEntryForm.open).not.toHaveBeenCalled();
  });

  it("shows what will carry forward at the end of FY 2026–27", async () => {
    const el = await mount();
    const yearEnd = (type) =>
      text($(el, `[data-type="${type}"] [data-id="year-end"]`));
    expect(yearEnd("General")).toBe("Carries forward9 days to FY 2027–28");
    expect(yearEnd("Privilege")).toBe("Carries forward10 days to FY 2027–28");
    expect(yearEnd("My Day")).toBe("LapsesOn 31 Mar 2027 if unused");
    expect($$(el, ".credit__label").map(text)).toEqual([
      "H1",
      "H2",
      "Year end"
    ]);
  });

  it("brings unused General and Privilege into the next leave year", async () => {
    jest.setSystemTime(new Date(2027, 4, 10, 10, 0, 0)); // 10 May 2027
    const el = await mount();
    expect(text($(el, '[data-id="year-title"]'))).toBe("FY 2027–28");
    // 9 General + 10 Privilege carried in, on top of 26 credited
    expect(balance(el, "General")).toBe("14");
    expect(balance(el, "Privilege")).toBe("17.5");
    expect(balance(el, "My Day")).toBe("1");
    expect($$(el, ".credit__label").map(text)[0]).toBe("↪ Carried in");

    $$(el, "button.year")[4].click(); // FY 2026–27, now ended
    await flush();
    expect(stat(el, "carried")).toBe("19");
    expect(text($(el, '[data-id="year-status"]'))).toBe(
      "Ended · 19 days carried forward · 1 day lapsed"
    );
    expect(balance(el, "General")).toBe("9");
    expect(balance(el, "My Day")).toBe("1");
  });

  it("still lapses everything under the quarterly policy", async () => {
    const el = await mount();
    $$(el, "button.year")[3].click(); // 2026 (Jan–Mar)
    await flush();
    expect(stat(el, "lapsed")).toBe("4.5");
    $$(el, "button.year")[4].click(); // FY 2026–27 starts fresh
    await flush();
    expect($$(el, ".credit__label").map(text)[0]).toBe("H1");
  });

  it("shows an empty state for a year without leaves", async () => {
    getLeaves.mockResolvedValue([]);
    const el = await mount();
    expect($(el, '[data-id="empty"]')).not.toBeNull();
    expect(stat(el, "available")).toBe("26");
  });
});
