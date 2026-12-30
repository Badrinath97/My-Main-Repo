import { createElement } from "lwc";
import LeaveEntryForm from "c/leaveEntryForm";
import saveLeave from "@salesforce/apex/LeaveTrackerController.saveLeave";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/LeaveTrackerController.saveLeave",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const LEAVES = [
  {
    id: "a0L000000000001",
    leaveType: "Privilege",
    startDate: "2026-05-04",
    endDate: "2026-05-08",
    days: 5
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(props = {}) {
  const el = createElement("c-leave-entry-form", { is: LeaveEntryForm });
  Object.assign(el, { leaves: LEAVES, ...props });
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const $$ = (el, s) => [...el.shadowRoot.querySelectorAll(s)];
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();

async function setField(el, field, value) {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  // c-leave-date-picker fires "change" like a native date input.
  const isPicker = input.tagName.toLowerCase() === "c-leave-date-picker";
  input.dispatchEvent(new CustomEvent(isPicker ? "change" : "input"));
  await flush();
}

const submit = (el) =>
  $(el, "form").dispatchEvent(new CustomEvent("submit", { cancelable: true }));

describe("c-leave-entry-form", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 24, 10, 0, 0));
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("offers the half-yearly types with what is left of each", async () => {
    const el = await mount({ defaultDate: "2027-01-11" });
    expect($$(el, ".type__label").map(text)).toEqual([
      "General Leave",
      "Privilege Leave",
      "My Day"
    ]);
    expect($$(el, ".type__left").map(text)).toEqual([
      "10 left",
      "10 left",
      "1 left"
    ]);
    expect(text($(el, '[data-id="subheading"]'))).toMatch(/FY 2026–27/);
  });

  it("switches to Planned / Sick for a date before April 2026", async () => {
    const el = await mount({ defaultDate: "2027-01-11" });
    await setField(el, "startDate", "2025-06-02");
    expect($$(el, ".type__label").map(text)).toEqual([
      "Planned Leave",
      "Sick Leave"
    ]);
    expect($(el, '.type[aria-pressed="true"]').dataset.value).toBe("Planned");
  });

  it("fills in the working days and follows the dates", async () => {
    // Fri 8 Jan 2027 to Tue 12 Jan 2027: 3 working days
    const el = await mount({ defaultDate: "2027-01-08" });
    await setField(el, "endDate", "2027-01-12");
    expect($(el, '[data-field="days"]').value).toBe("3");
    expect(text($(el, '[data-id="days-hint"]'))).toBe(
      "3 days Mon–Fri · 2 weekend days skipped"
    );
    expect(text($(el, '[data-id="after"]'))).toBe("7");
  });

  it("blocks a leave that needs more days than are left and disables Save", async () => {
    const el = await mount({ defaultDate: "2027-01-11" });
    $(el, '.type[data-value="My Day"]').click();
    await flush();
    await setField(el, "endDate", "2027-01-12");
    expect(text($(el, '[data-id="after"]'))).toBe("-1");
    expect(text($(el, ".preview__warning"))).toMatch(
      /Not enough My Day: 1 day short/
    );
    // Only the balance card warns; no second error line.
    expect($(el, '[data-id="blocker"]')).toBeNull();
    expect($(el, '[data-id="save"]').disabled).toBe(true);
    submit(el);
    await flush();
    expect(saveLeave).not.toHaveBeenCalled();

    // Back within the balance: Save works again.
    await setField(el, "endDate", "2027-01-11");
    expect($(el, ".preview__warning")).toBeNull();
    expect($(el, '[data-id="save"]').disabled).toBe(false);
  });

  it("shows None left and blocks a type that is used up", async () => {
    const leaves = [
      ...LEAVES,
      {
        id: "a0L000000000002",
        leaveType: "My Day",
        startDate: "2026-09-07",
        endDate: "2026-09-07",
        days: 1
      }
    ];
    const el = await mount({ defaultDate: "2026-12-31", leaves });
    expect(text($(el, '.type[data-value="My Day"] .type__left'))).toBe(
      "None left"
    );
    $(el, '.type[data-value="My Day"]').click();
    await flush();
    expect(text($(el, ".preview__warning"))).toMatch(
      /Not enough My Day: 1 day short/
    );
    expect($(el, '[data-id="blocker"]')).toBeNull();
    expect($(el, '[data-id="save"]').disabled).toBe(true);
  });

  it("lets a later leave use a credit that arrives before it", async () => {
    jest.setSystemTime(new Date(2026, 5, 1, 10, 0, 0)); // 1 Jun 2026
    const leaves = [
      {
        id: "a0L000000000003",
        leaveType: "General",
        startDate: "2026-05-04",
        endDate: "2026-05-08",
        days: 5
      }
    ];
    // June: the April credit is used up; October's has not arrived.
    const june = await mount({ defaultDate: "2026-06-15", leaves });
    expect(text($(june, ".preview__warning"))).toMatch(
      /1 day short\. .*More arrives on 1 Oct 2026 \(\+5\)\./
    );
    expect($(june, '[data-id="save"]').disabled).toBe(true);
    document.body.removeChild(june);

    // October: the 1 Oct credit counts, so it can be booked now.
    const october = await mount({ defaultDate: "2026-10-12", leaves });
    expect($(october, ".preview__warning")).toBeNull();
    expect(text($(october, '.type[data-value="General"] .type__left'))).toBe(
      "5 left"
    );
    expect($(october, '[data-id="save"]').disabled).toBe(false);
  });

  it("blocks overlapping leaves", async () => {
    const el = await mount({ defaultDate: "2026-05-07" });
    expect(text($(el, '[data-id="blocker"]'))).toMatch(/overlaps/);
    submit(el);
    await flush();
    expect(saveLeave).not.toHaveBeenCalled();
  });

  it("saves a half day and closes with the result", async () => {
    const saved = { id: "a0L000000000009", leaveType: "General" };
    saveLeave.mockResolvedValue(saved);
    const el = await mount({ defaultDate: "2027-01-11" });
    const closed = jest.fn();
    el.addEventListener("close", closed);
    const half = $(el, '[data-id="half-day"]');
    half.checked = true;
    half.dispatchEvent(new CustomEvent("change"));
    await flush();
    await setField(el, "notes", "  Dentist ");
    submit(el);
    await flush();
    expect(saveLeave).toHaveBeenCalledWith({
      leave: {
        id: null,
        leaveType: "General",
        startDate: "2027-01-11",
        endDate: "2027-01-11",
        days: 0.5,
        notes: "Dentist"
      }
    });
    expect(closed.mock.calls[0][0].detail).toEqual(saved);
  });

  it("keeps the days of a leave being edited", async () => {
    const el = await mount({ record: LEAVES[0], label: "Edit leave" });
    expect($(el, '[data-field="days"]').value).toBe("5");
    // Leaving itself out, the whole 7.5 credited so far is left.
    expect(text($(el, '.type[data-value="Privilege"] .type__left'))).toBe(
      "15 left"
    );
    expect($(el, '[data-id="blocker"]')).toBeNull();
  });

  it("shows server errors in the dialog", async () => {
    saveLeave.mockRejectedValue({ body: { message: "Server says no" } });
    const el = await mount({ defaultDate: "2027-01-11" });
    submit(el);
    await flush();
    expect(text($(el, ".alert"))).toBe("Server says no");
  });
});
