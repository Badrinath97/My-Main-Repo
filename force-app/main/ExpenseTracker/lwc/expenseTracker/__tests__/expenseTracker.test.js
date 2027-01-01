import { createElement } from "lwc";
import ExpenseTracker from "c/expenseTracker";
import getConfig from "@salesforce/apex/ExpenseTrackerController.getConfig";
import getMonth from "@salesforce/apex/ExpenseTrackerController.getMonth";
import getYear from "@salesforce/apex/ExpenseTrackerController.getYear";
import getAccounts from "@salesforce/apex/ExpenseTrackerController.getAccounts";
import getTags from "@salesforce/apex/ExpenseTrackerController.getTags";
import deleteTransaction from "@salesforce/apex/ExpenseTrackerController.deleteTransaction";
import ExpenseTransactionForm from "c/expenseTransactionForm";
import ExpenseGuide from "c/expenseGuide";
import LightningConfirm from "lightning/confirm";

jest.mock(
  "@salesforce/apex/ExpenseTrackerController.getConfig",
  () => {
    const { createApexTestWireAdapter } = require("@salesforce/sfdx-lwc-jest");
    return { default: createApexTestWireAdapter(jest.fn()) };
  },
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.getMonth",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.getYear",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.getAccounts",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.getTags",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.deleteTransaction",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.deleteAccount",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock(
  "lightning/confirm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
// lightning/modal has no Jest stub; the forms are exercised in the org.
jest.mock(
  "c/expenseTransactionForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/expenseAccountForm",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);
jest.mock(
  "c/expenseGuide",
  () => ({ __esModule: true, default: { open: jest.fn() } }),
  { virtual: true }
);

const CONFIG = {
  transactionTypes: [
    { value: "Expense", label: "Expense", kind: "spent", cashFlow: "Outflow" },
    { value: "Income", label: "Income", kind: "income", cashFlow: "Inflow" },
    {
      value: "Investment",
      label: "Investment",
      kind: "saved",
      cashFlow: "Outflow"
    }
  ],
  categories: [{ value: "Food", label: "Food", appliesTo: ["Expense"] }],
  paymentMethods: [{ value: "Cash", label: "Cash" }],
  accountTypes: [{ value: "Bank Account", label: "Bank Account" }]
};

const MONTH = {
  year: 2026,
  month: 9,
  totalCount: 1,
  isTruncated: false,
  days: [
    {
      transactionDate: "2026-09-04",
      spent: 140,
      income: 0,
      saved: 0,
      transferred: 0,
      transactions: [
        {
          id: "t1",
          description: "Lunch",
          amount: 140,
          transactionType: "Expense",
          category: "Food",
          kind: "spent",
          transactionDate: "2026-09-04"
        }
      ]
    }
  ],
  summary: {
    income: 0,
    spent: 140,
    saved: 0,
    net: -140,
    creditSpent: 0,
    transactionCount: 1,
    spendingByCategory: [
      { key: "Food", label: "Food", amount: 140, count: 1, percent: 100 }
    ]
  }
};

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));

function render(props = {}) {
  const element = createElement("c-expense-tracker", { is: ExpenseTracker });
  Object.assign(element, { currencyCode: "USD", ...props });
  document.body.appendChild(element);
  getConfig.emit(CONFIG);
  return element;
}

const lastFilter = () =>
  getMonth.mock.calls[getMonth.mock.calls.length - 1][0].filter;
const shadow = (element, selector) =>
  element.shadowRoot.querySelector(selector);

describe("c-expense-tracker", () => {
  beforeEach(() => {
    jest.useFakeTimers({ doNotFake: ["setTimeout"] });
    jest.setSystemTime(new Date(2026, 8, 15)); // 15 Sep 2026
    getMonth.mockResolvedValue(MONTH);
    getYear.mockResolvedValue({
      year: 2026,
      months: [],
      income: 0,
      spent: 0,
      saved: 0,
      net: 0
    });
    getAccounts.mockResolvedValue([]);
    getTags.mockResolvedValue(["Bujji"]);
  });

  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.useRealTimers();
    jest.clearAllMocks();
  });

  it("loads the current month, summary and ledger", async () => {
    const element = render();
    await flush();

    expect(getMonth).toHaveBeenCalledTimes(1);
    expect(lastFilter()).toMatchObject({
      year: 2026,
      month: 9,
      sortDirection: "DESC"
    });
    expect(getAccounts).toHaveBeenCalledWith({
      year: 2026,
      month: 9,
      includeInactive: true
    });
    expect(shadow(element, "c-savings-month-picker").value).toBe("2026-09");
    expect(shadow(element, "c-expense-month-summary").summary).toEqual(
      MONTH.summary
    );
    expect(shadow(element, "c-expense-ledger").days).toEqual(MONTH.days);
  });

  it("moves to the previous month across the year boundary", async () => {
    jest.setSystemTime(new Date(2026, 0, 10));
    const element = render();
    await flush();

    shadow(element, '[data-id="previous"]').click();
    await flush();

    expect(lastFilter()).toMatchObject({ year: 2025, month: 12 });
    expect(shadow(element, "c-savings-month-picker").value).toBe("2025-12");
    expect(shadow(element, '[data-id="today"]').disabled).toBe(false);
  });

  it("jumps to a month chosen in the month picker", async () => {
    const element = render();
    await flush();
    const picker = shadow(element, "c-savings-month-picker");
    expect(picker.legend).toBe("");

    picker.dispatchEvent(
      new CustomEvent("change", { detail: { year: 2024, month: 3 } })
    );
    await flush();

    expect(lastFilter()).toMatchObject({ year: 2024, month: 3 });
    expect(getAccounts).toHaveBeenLastCalledWith({
      year: 2024,
      month: 3,
      includeInactive: true
    });
    expect(shadow(element, "c-savings-month-picker").value).toBe("2024-03");
  });

  it("opens the type and category guide from the info button", async () => {
    const element = render();
    await flush();
    shadow(element, '[data-id="guide"]').click();
    expect(ExpenseGuide.open).toHaveBeenCalledWith(
      expect.objectContaining({
        config: expect.objectContaining({
          transactionTypes: expect.any(Array)
        })
      })
    );
  });

  it("applies instance scope to every request", async () => {
    render({ transactionTypes: "Expense", paymentMethods: "Cash" });
    await flush();
    expect(lastFilter()).toMatchObject({
      scopeTransactionTypes: ["Expense"],
      scopePaymentMethods: ["Cash"]
    });
  });

  it("turns a summary tile into a type filter", async () => {
    const element = render();
    await flush();

    shadow(element, "c-expense-month-summary").dispatchEvent(
      new CustomEvent("focusselect", { detail: { focus: "saved" } })
    );
    await flush();
    expect(lastFilter()).toMatchObject({
      transactionTypes: ["Investment"],
      creditOnly: false
    });

    shadow(element, "c-expense-month-summary").dispatchEvent(
      new CustomEvent("focusselect", { detail: { focus: "credit" } })
    );
    await flush();
    expect(lastFilter()).toMatchObject({
      transactionTypes: [],
      creditOnly: true
    });
  });

  it("opens the Daily view filtered when an insight row is picked", async () => {
    const element = render({ defaultView: "insights" });
    await flush();

    const panels = element.shadowRoot.querySelectorAll("c-expense-breakdown");
    expect(panels.length).toBeGreaterThan(0);
    expect(panels[0].buckets).toEqual(MONTH.summary.spendingByCategory);

    panels[0].dispatchEvent(
      new CustomEvent("select", {
        detail: { dimension: "category", key: "Food", focus: "spent" }
      })
    );
    await flush();

    expect(lastFilter()).toMatchObject({
      categories: ["Food"],
      transactionTypes: ["Expense"]
    });
    expect(shadow(element, "c-expense-ledger")).not.toBeNull();
  });

  it("limits the offered views", async () => {
    const element = render({ visibleViews: "daily,year" });
    await flush();
    const views = [...element.shadowRoot.querySelectorAll("[data-view]")].map(
      (b) => b.dataset.view
    );
    expect(views).toEqual(["daily", "year"]);
  });

  it("loads the year view and opens a picked month", async () => {
    const element = render();
    await flush();

    shadow(element, '[data-view="year"]').click();
    await flush();
    expect(getYear).toHaveBeenCalledWith({
      year: 2026,
      transactionTypes: [],
      paymentMethods: []
    });
    expect(shadow(element, ".period-label").textContent).toBe("2026");

    shadow(element, "c-expense-year-view").dispatchEvent(
      new CustomEvent("monthselect", { detail: { year: 2026, month: 3 } })
    );
    await flush();
    expect(lastFilter()).toMatchObject({ year: 2026, month: 3 });
    expect(shadow(element, "c-expense-ledger")).not.toBeNull();
  });

  it("opens the form for a day and reloads after saving", async () => {
    ExpenseTransactionForm.open.mockImplementation(async (props) => {
      props.onsaved({
        stopPropagation() {},
        detail: {
          transaction: { description: "Tea", transactionDate: "2026-09-04" }
        }
      });
      return { savedCount: 1 };
    });
    const element = render();
    await flush();
    getMonth.mockClear();

    shadow(element, "c-expense-ledger").dispatchEvent(
      new CustomEvent("addforday", { detail: { date: "2026-09-04" } })
    );
    await flush();

    const props = ExpenseTransactionForm.open.mock.calls[0][0];
    expect(props.record).toEqual({ transactionDate: "2026-09-04" });
    expect(props.tags).toEqual(["Bujji"]);
    expect(getMonth).toHaveBeenCalledTimes(1);
  });

  it("deletes a transaction after confirmation", async () => {
    LightningConfirm.open.mockResolvedValue(true);
    deleteTransaction.mockResolvedValue();
    const element = render();
    await flush();

    shadow(element, "c-expense-ledger").dispatchEvent(
      new CustomEvent("delete", { detail: { id: "t1" } })
    );
    await flush();

    expect(LightningConfirm.open.mock.calls[0][0].message).toContain("Lunch");
    expect(deleteTransaction).toHaveBeenCalledWith({ recordId: "t1" });
  });

  it("shows an error when the month cannot be loaded", async () => {
    getMonth.mockRejectedValue({ body: { message: "No access" } });
    const element = render();
    await flush();
    expect(shadow(element, '[role="alert"]').textContent.trim()).toBe(
      "No access"
    );
  });
});
