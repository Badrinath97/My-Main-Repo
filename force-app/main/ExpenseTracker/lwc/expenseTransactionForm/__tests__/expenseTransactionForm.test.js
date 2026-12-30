import { createElement } from "lwc";
import ExpenseTransactionForm from "c/expenseTransactionForm";
import saveTransaction from "@salesforce/apex/ExpenseTrackerController.saveTransaction";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.saveTransaction",
  () => ({ default: jest.fn() }),
  { virtual: true }
);
jest.mock("c/expenseAccountForm", () => ({ default: { open: jest.fn() } }), {
  virtual: true
});

const CONFIG = {
  transactionTypes: [
    { label: "Expense", value: "Expense", cashFlow: "Outflow" },
    { label: "Income", value: "Income", cashFlow: "Inflow" }
  ],
  categories: [
    { label: "Groceries", value: "Groceries", appliesTo: ["Expense"] },
    { label: "Salary", value: "Salary", appliesTo: ["Income"] }
  ],
  paymentMethods: [
    { label: "UPI", value: "UPI" },
    {
      label: "Credit Card",
      value: "Credit Card",
      appliesTo: ["Credit Card"],
      requiresAccount: true,
      isCredit: true
    }
  ],
  accountTypes: [{ label: "Credit Card", value: "Credit Card" }]
};
const ACCOUNTS = [
  { id: "a1", name: "Amazon Credit Card", accountType: "Credit Card" }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const $ = (el, selector) => el.shadowRoot.querySelector(selector);

function mount(props = {}) {
  const el = createElement("c-expense-transaction-form", {
    is: ExpenseTransactionForm
  });
  Object.assign(el, {
    label: "Add transaction",
    config: CONFIG,
    accounts: ACCOUNTS,
    ...props
  });
  document.body.appendChild(el);
  return el;
}

async function type(el, field, value) {
  const input = $(el, `[data-field="${field}"]`);
  input.value = value;
  input.dispatchEvent(
    new CustomEvent(input.tagName === "SELECT" ? "change" : "input")
  );
  await flush();
}

describe("c-expense-transaction-form", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("draws the title in the dark panel with native fields", () => {
    const el = mount();
    expect($(el, ".panel .head__title").textContent).toBe("Add transaction");
    expect($(el, "lightning-input")).toBeNull();
    expect($(el, "lightning-combobox")).toBeNull();
    expect($(el, 'input[data-field="amount"]')).not.toBeNull();
  });

  it("shows every error on Save and does not call Apex", async () => {
    const el = mount();
    $(el, '[data-id="save"]').click();
    await flush();
    const errors = [...el.shadowRoot.querySelectorAll(".error")].map(
      (e) => e.textContent
    );
    expect(errors).toEqual(["Enter the amount.", "Enter a description."]);
    expect(saveTransaction).not.toHaveBeenCalled();
  });

  it("requires an account for Credit Card and resets it for other methods", async () => {
    const el = mount();
    await type(el, "amount", "12.50");
    await type(el, "description", "Eggs");
    await type(el, "paymentMethod", "Credit Card");
    await type(el, "accountId", "a1");
    expect($(el, '[data-field="accountId"]').value).toBe("a1");

    await type(el, "paymentMethod", "UPI");
    expect($(el, '[data-field="accountId"]').value).toBe("");

    await type(el, "paymentMethod", "Credit Card");
    $(el, '[data-id="save"]').click();
    await flush();
    expect($(el, ".field_invalid .error").textContent).toBe(
      "Choose which account was used for Credit Card."
    );
  });

  it("rejects a zero amount and more than two decimals", async () => {
    const el = mount();
    await type(el, "description", "Tea");
    await type(el, "amount", "0");
    $(el, '[data-id="save"]').click();
    await flush();
    expect($(el, ".error").textContent).toBe(
      "Enter an amount greater than zero."
    );
    await type(el, "amount", "1.234");
    expect($(el, ".error").textContent).toBe("Use at most 2 decimal places.");
    await type(el, "amount", "1.1");
    expect($(el, ".error")).toBeNull();
  });

  it("saves the draft as the Apex payload", async () => {
    saveTransaction.mockResolvedValue({ id: "t1", description: "Eggs" });
    const el = mount();
    const closed = jest.fn();
    el.addEventListener("close", closed);
    await type(el, "amount", "12.50");
    await type(el, "description", " Eggs ");
    await type(el, "category", "Groceries");
    await type(el, "notes", "1 tray");
    $(el, '[data-id="save"]').click();
    await flush();

    expect(saveTransaction).toHaveBeenCalledWith({
      txn: expect.objectContaining({
        transactionType: "Expense",
        amount: 12.5,
        description: "Eggs",
        category: "Groceries",
        paymentMethod: null,
        accountId: null,
        notes: "1 tray"
      })
    });
    expect(closed.mock.calls[0][0].detail.savedCount).toBe(1);
  });

  it("uses the Media Tracker date picker for the date and saves what is picked", async () => {
    saveTransaction.mockResolvedValue({ id: "t1" });
    const el = mount({ record: { transactionDate: "2026-09-01" } });
    const picker = $(el, "c-media-date-picker");
    expect(picker.value).toBe("2026-09-01");
    // Type a new date into the picker as DD-MM-YYYY.
    const input = picker.shadowRoot.querySelector("input");
    input.value = "29092026";
    input.dispatchEvent(new CustomEvent("input"));
    await flush();
    await type(el, "amount", "10");
    await type(el, "description", "Fuel");
    $(el, '[data-id="save"]').click();
    await flush();

    expect(saveTransaction.mock.calls[0][0].txn.transactionDate).toBe(
      "2026-09-29"
    );
  });

  it("marks the picker invalid when the date is cleared", async () => {
    const el = mount();
    const picker = $(el, "c-media-date-picker");
    const input = picker.shadowRoot.querySelector("input");
    input.value = "";
    input.dispatchEvent(new CustomEvent("input"));
    await flush();
    $(el, '[data-id="save"]').click();
    await flush();

    expect(picker.invalid).toBe(true);
    expect(el.shadowRoot.textContent).toContain("Choose the date.");
    expect(saveTransaction).not.toHaveBeenCalled();
  });
});
