import { createElement } from "lwc";
import SavingsTracker from "c/savingsTracker";
import getSavings from "@salesforce/apex/SavingsTrackerController.getSavings";
import deleteDeposit from "@salesforce/apex/SavingsTrackerController.deleteDeposit";
import SavingsDepositForm from "c/savingsDepositForm";
import SavingsGoalForm from "c/savingsGoalForm";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/SavingsTrackerController.getSavings",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/SavingsTrackerController.deleteDeposit",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the forms are exercised in the org.
jest.mock(
  "c/savingsDepositForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/savingsGoalForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const MONTHS = [
  {
    id: "a01000000000012",
    monthStart: "2026-12-01",
    name: "December 2026",
    target: 10000,
    saved: 4500,
    remarks: "Emergency fund",
    deposits: [
      {
        id: "a02000000000002",
        savedOn: "2026-12-15",
        notes500: 4,
        notes200: 2,
        notes100: 0,
        notes50: 0,
        notes20: 0,
        notes10: 0,
        coins: 100,
        amount: 2500,
        remarks: "Bonus"
      },
      {
        id: "a02000000000001",
        savedOn: "2026-12-01",
        notes500: 3,
        notes200: 0,
        notes100: 5,
        notes50: 0,
        notes20: 0,
        notes10: 0,
        coins: 0,
        amount: 2000,
        remarks: null
      }
    ]
  },
  {
    id: "a01000000000011",
    monthStart: "2026-11-01",
    name: "November 2026",
    target: 8000,
    saved: 9000,
    remarks: null,
    deposits: [
      {
        id: "a02000000000011",
        savedOn: "2026-11-05",
        notes500: 18,
        notes200: 0,
        notes100: 0,
        notes50: 0,
        notes20: 0,
        notes10: 0,
        coins: 0,
        amount: 9000,
        remarks: null
      }
    ]
  },
  {
    id: "a01000000000010",
    monthStart: "2026-10-01",
    name: "October 2026",
    target: 8000,
    saved: 8000,
    remarks: null,
    deposits: [
      {
        id: "a02000000000010",
        savedOn: "2026-10-03",
        notes500: 15,
        notes200: 0,
        notes100: 5,
        notes50: 0,
        notes20: 0,
        notes10: 0,
        coins: 0,
        amount: 8000,
        remarks: null
      }
    ]
  }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(props = {}) {
  const el = createElement("c-savings-tracker", { is: SavingsTracker });
  Object.assign(el, props);
  document.body.appendChild(el);
  return el;
}

const q = (el, id) => el.shadowRoot.querySelector(`[data-id="${id}"]`);
const text = (el, id) => q(el, id).textContent.replace(/\s+/g, " ").trim();
const picker = (el) => q(el, "month-picker").shadowRoot;
const monthShown = (el) =>
  picker(el).querySelector('[data-id="label"]').textContent.trim();

describe("c-savings-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 11, 21, 10, 0, 0)); // 21 Dec 2026, local
    getSavings.mockResolvedValue(MONTHS);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("shows this month's progress against the goal", async () => {
    const el = mount();
    await flush();
    expect(monthShown(el)).toBe("December 2026");
    expect(text(el, "saved")).toBe("₹4,500");
    expect(text(el, "goal")).toBe("of your ₹10,000 goal");
    expect(text(el, "percent")).toBe("45%");
    // Day 21 of 31: ₹6,774 expected by now, so ₹4,500 is behind.
    expect(text(el, "status")).toContain("A little behind");
    // ₹5,500 left over the 11 days from today.
    expect(text(el, "pace")).toContain("₹5,500 to go · 11 days left.");
    expect(text(el, "pace")).toContain("about ₹500 a day (₹3,500 a week)");
    expect(text(el, "saving-for")).toBe("Saving for: Emergency fund");
  });

  it("shows the total saved and every note in the jar, across all months", async () => {
    const el = mount();
    await flush();
    expect(text(el, "all-time")).toBe("₹21,500");
    // 7 + 18 + 15 of ₹500, 2 of ₹200, 5 + 5 of ₹100, plus coins.
    const notes = [...q(el, "jar").querySelectorAll(".note")].map((n) =>
      [".note__label", ".note__count", ".note__amount", ".note__pct"].map(
        (cls) => n.querySelector(cls).textContent.trim()
      )
    );
    expect(notes).toEqual([
      ["₹500", "40 notes", "₹20,000", "93%"],
      ["₹200", "2 notes", "₹400", "2%"],
      ["₹100", "10 notes", "₹1,000", "5%"],
      ["Coins", "loose", "₹100", "0%"]
    ]);
    expect(text(el, "jar-summary")).toBe(
      "52 notes in the jar · since October 2026"
    );
  });

  it("takes withdrawals out of the jar but not out of the month's savings", async () => {
    const withdrawal = {
      id: "a02000000000099",
      savedOn: "2026-12-18",
      isWithdrawal: true,
      category: "Medical",
      notes500: 3,
      amount: 1500,
      remarks: "Hospital bill"
    };
    getSavings.mockResolvedValue([
      {
        ...MONTHS[0],
        withdrawn: 1500,
        deposits: [withdrawal, ...MONTHS[0].deposits]
      },
      ...MONTHS.slice(1)
    ]);
    const el = mount();
    await flush();
    // The goal still counts what was saved this month.
    expect(text(el, "saved")).toBe("₹4,500");
    // The ring key and the orange arc: ₹3,000 kept, ₹1,500 taken out.
    expect(text(el, "month-out")).toContain("Kept ₹3,000");
    expect(text(el, "month-out")).toContain("Taken out ₹1,500");
    expect(q(el, "ring-out")).not.toBeNull();
    expect(q(el, "ring-out").getAttribute("stroke-dasharray")).not.toMatch(
      /^0(\.0+)? /
    );
    // December's bar has a taken-out part; the table lists it too.
    const decBar = q(el, "year-bars").querySelector('[data-key="2026-12"]');
    expect(decBar.querySelector('[data-id="bar-out"]')).not.toBeNull();
    expect(decBar.querySelector(".tip").textContent).toContain(
      "₹1,500 taken out"
    );
    // The jar holds ₹21,500 saved minus ₹1,500 taken out.
    expect(text(el, "all-time")).toBe("₹20,000");
    expect(text(el, "jar-out")).toContain("₹21,500 saved · ₹1,500 taken out");
    const first = q(el, "jar").querySelector(".note__count");
    expect(first.textContent).toBe("37 notes");

    expect(text(el, "deposit-count")).toBe("2 deposits · 1 withdrawal");
    const row = q(el, "deposits").querySelector(".deposit_out");
    expect(row.textContent).toContain("− ₹1,500");
    expect(row.textContent).toContain("Taken out · Medical");
    expect(row.textContent).toContain("Hospital bill");

    SavingsDepositForm.open.mockResolvedValue(undefined);
    q(el, "take-out").click();
    await flush();
    const args = SavingsDepositForm.open.mock.calls[0][0];
    expect(args.withdrawal).toBe(true);
    expect(args.available.notes500).toBe(37);

    // Editing the withdrawal offers its own notes back.
    row.querySelector('[data-action="edit"]').click();
    await flush();
    const editArgs = SavingsDepositForm.open.mock.calls[1][0];
    expect(editArgs.label).toBe("Edit withdrawal");
    expect(editArgs.available.notes500).toBe(40);
  });

  it("fills the middle of the hero with the month in numbers", async () => {
    const el = mount();
    await flush();
    const deposits = q(el, "fact-deposits");
    expect(deposits.querySelector(".fact__value").textContent).toBe("2");
    expect(deposits.querySelector(".fact__caption").textContent).toBe(
      "last on 15 Dec 2026"
    );
    expect(text(el, "fact-notes")).toContain("14");
    expect(text(el, "fact-notes")).toContain("mostly ₹500 notes");
    // November saved ₹9,000, December ₹4,500 so far.
    expect(text(el, "fact-change")).toContain("vs Nov");
    expect(text(el, "fact-change")).toContain("−");
    expect(q(el, "fact-change").className).toContain("fact_down");
    expect(text(el, "fact-days")).toContain("11days, today included");
    // ₹21,500 in the jar: next round total is ₹25,000.
    expect(text(el, "milestone")).toContain("₹25,000");
    expect(text(el, "milestone")).toContain("₹3,500 to go");
  });

  it("shows the month's notes above its deposits", async () => {
    const el = mount();
    await flush();
    const chips = [...q(el, "month-notes").querySelectorAll(".chip")].map((c) =>
      c.textContent.trim()
    );
    expect(chips).toEqual(["₹500 × 7", "₹200 × 2", "₹100 × 5", "₹100 coins"]);
    const rows = q(el, "deposits").querySelectorAll(".deposit");
    expect(rows).toHaveLength(2);
    expect(rows[0].textContent).toContain("+ ₹2,500");
    expect(rows[0].textContent).toContain("Bonus");
    expect(text(el, "deposit-count")).toBe("2 deposits");
  });

  it("summarises the year and the goal streak", async () => {
    const el = mount();
    await flush();
    expect(text(el, "average")).toBe("₹7,167"); // ₹21,500 over 3 months
    expect(text(el, "year-saved")).toBe("₹21,500");
    expect(text(el, "goals-met")).toBe("2 of 3");
    expect(text(el, "streak")).toBe("🔥 2 months");
    expect(q(el, "year-bars").querySelectorAll("button")).toHaveLength(12);
  });

  it("moves between months and back", async () => {
    const el = mount();
    await flush();
    q(el, "prev").click();
    await flush();
    expect(monthShown(el)).toBe("November 2026");
    expect(text(el, "status")).toContain("Goal reached");
    expect(text(el, "pace")).toContain("₹1,000 more than you planned");
    // One deposit: no summary line repeating it.
    expect(q(el, "month-notes")).toBeNull();
    expect(q(el, "deposits").textContent).toContain("₹500 × 18");
    // The jar total does not change with the month on screen.
    expect(text(el, "all-time")).toBe("₹21,500");

    q(el, "this-month").click();
    await flush();
    expect(monthShown(el)).toBe("December 2026");
    expect(q(el, "this-month")).toBeNull();
  });

  it("jumps to any month from the month picker", async () => {
    const el = mount();
    await flush();
    expect(q(el, "month-picker").caption).toBe("This month");
    expect(q(el, "month-picker").marked).toEqual(
      expect.arrayContaining(["2026-12", "2026-11", "2026-10"])
    );
    picker(el).querySelector('[data-id="trigger"]').click();
    await flush();
    picker(el).querySelector('[data-key="2026-10"]').click();
    await flush();
    expect(monthShown(el)).toBe("October 2026");
    expect(q(el, "month-picker").caption).toBe("Looking back");
    expect(q(el, "this-month")).not.toBeNull();
  });

  it("lets you plan future months but not deposit in them", async () => {
    const el = mount();
    await flush();
    q(el, "next").click();
    await flush();
    expect(monthShown(el)).toBe("January 2027");
    expect(q(el, "status")).toBeNull(); // no pill without a goal
    expect(text(el, "goal-prompt")).toContain("Pick a target for the month");
    expect(text(el, "percent")).toBe("₹0"); // the ring shows what was saved
    expect(q(el, "add-deposit").disabled).toBe(true);
    expect(q(el, "future-month")).not.toBeNull();
  });

  it("opens the goal form with the month and the last goal", async () => {
    SavingsGoalForm.open.mockResolvedValue(undefined);
    const el = mount();
    await flush();
    q(el, "next").click();
    await flush();
    q(el, "set-goal").click();
    expect(SavingsGoalForm.open).toHaveBeenCalledWith(
      expect.objectContaining({
        label: "Savings goal for January 2027",
        monthStart: "2027-01-01",
        previousTarget: 10000
      })
    );
  });

  it("adds a deposit dated today and reloads", async () => {
    SavingsDepositForm.open.mockResolvedValue({
      id: "a02000000000003",
      savedOn: "2026-12-21",
      amount: 500
    });
    const el = mount();
    await flush();
    q(el, "add-deposit").click();
    await flush();
    expect(SavingsDepositForm.open).toHaveBeenCalledWith(
      expect.objectContaining({
        defaultDate: "2026-12-21",
        maxDate: "2026-12-21",
        record: undefined
      })
    );
    expect(getSavings).toHaveBeenCalledTimes(2);
  });

  it("deletes a deposit after confirmation", async () => {
    LightningConfirm.open.mockResolvedValue(true);
    deleteDeposit.mockResolvedValue();
    const el = mount();
    await flush();
    q(el, "deposits").querySelector('[data-action="delete"]').click();
    await flush();
    expect(LightningConfirm.open).toHaveBeenCalled();
    expect(deleteDeposit).toHaveBeenCalledWith({ recordId: "a02000000000002" });
    expect(getSavings).toHaveBeenCalledTimes(2);
  });
  it("explains empty goal stats instead of showing a dash", async () => {
    getSavings.mockResolvedValue([{ ...MONTHS[0], target: null, saved: 4500 }]);
    const el = mount();
    await flush();
    expect(text(el, "goals-met")).toBe("0");
    expect(text(el, "streak")).toBe("0 months");
    const captions = [...el.shadowRoot.querySelectorAll(".stat__caption")].map(
      (c) => c.textContent
    );
    expect(captions).toContain("set a monthly goal to start");
    expect(captions).toContain("reach a goal to start a streak");
  });

  it("shows a readable error when loading fails", async () => {
    getSavings.mockRejectedValue({ body: { message: "No access" } });
    const el = mount();
    await flush();
    expect(el.shadowRoot.querySelector('[role="alert"]').textContent).toContain(
      "No access"
    );
  });
});
