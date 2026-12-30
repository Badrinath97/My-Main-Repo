import { createElement } from "lwc";
import LeaveDetailModal from "c/leaveDetailModal";
import deleteLeave from "@salesforce/apex/LeaveTrackerController.deleteLeave";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/LeaveTrackerController.deleteLeave",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const LEAVE = {
  id: "a0L000000000001",
  name: "LV-00012",
  leaveType: "Privilege",
  startDate: "2026-12-18",
  endDate: "2026-12-22",
  days: 3,
  notes: "Trip home"
};

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

async function mount(props = {}) {
  const el = createElement("c-leave-detail-modal", { is: LeaveDetailModal });
  Object.assign(el, {
    record: LEAVE,
    leaves: [LEAVE],
    today: "2026-12-31",
    ...props
  });
  document.body.appendChild(el);
  await flush();
  return el;
}

const $ = (el, s) => el.shadowRoot.querySelector(s);
const text = (node) => node.textContent.replace(/\s+/g, " ").trim();
const row = (el, key) => text($(el, `[data-row="${key}"] .fact__value`));

describe("c-leave-detail-modal", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("shows the leave's details", async () => {
    const el = await mount();
    expect(text($(el, '[data-id="heading"]'))).toBe("Privilege Leave");
    expect(text($(el, '[data-id="status"]'))).toBe("Taken");
    expect(text($(el, '[data-id="dates"]'))).toBe(
      "Fri, 18 Dec → Tue, 22 Dec 2026"
    );
    expect(text($(el, '[data-id="days"]'))).toBe("3");
    expect(row(el, "span")).toBe("5 days on the calendar · 3 days Mon–Fri");
    expect(row(el, "year")).toBe("FY 2026–27 · half-yearly policy");
    expect(row(el, "left")).toBe("12 in FY 2026–27");
    expect(text($(el, '[data-id="notes"] .note__text'))).toBe("Trip home");
  });

  it("closes with edit", async () => {
    const el = await mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    $(el, '[data-id="edit"]').click();
    expect(closed.mock.calls[0][0].detail).toEqual({ action: "edit" });
  });

  it("asks before deleting, and can keep the leave", async () => {
    const el = await mount();
    $(el, '[data-id="delete"]').click();
    await flush();
    expect(text($(el, ".confirm__text"))).toMatch(
      /Delete this Privilege Leave/
    );
    $(el, '[data-id="keep"]').click();
    await flush();
    expect($(el, '[data-id="confirm"]')).toBeNull();
    expect(deleteLeave).not.toHaveBeenCalled();
  });

  it("deletes after confirming and closes with deleted", async () => {
    deleteLeave.mockResolvedValue();
    const el = await mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    $(el, '[data-id="delete"]').click();
    await flush();
    $(el, '[data-id="confirm-delete"]').click();
    await flush();
    expect(deleteLeave).toHaveBeenCalledWith({ recordId: LEAVE.id });
    expect(closed.mock.calls[0][0].detail).toEqual({ action: "deleted" });
  });

  it("shows a failed delete in the dialog", async () => {
    deleteLeave.mockRejectedValue({ body: { message: "No access" } });
    const el = await mount();
    $(el, '[data-id="delete"]').click();
    await flush();
    $(el, '[data-id="confirm-delete"]').click();
    await flush();
    expect(text($(el, ".alert"))).toBe("No access");
  });
});
