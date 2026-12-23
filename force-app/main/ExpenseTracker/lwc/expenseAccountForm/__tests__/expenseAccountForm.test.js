import { createElement } from "lwc";
import ExpenseAccountForm from "c/expenseAccountForm";
import saveAccount from "@salesforce/apex/ExpenseTrackerController.saveAccount";

// lightning/modal has no Jest stub; see jest-mocks/lightning/modal.js.
jest.mock(
  "lightning/modal",
  () => require("../../../../../../jest-mocks/lightning/modal"),
  { virtual: true }
);
jest.mock(
  "@salesforce/apex/ExpenseTrackerController.saveAccount",
  () => ({ default: jest.fn() }),
  { virtual: true }
);

const TYPES = [
  { label: "Bank Account", value: "Bank Account" },
  { label: "Credit Card", value: "Credit Card", isCredit: true }
];

// eslint-disable-next-line @lwc/lwc/no-async-operation
const flush = () => new Promise((resolve) => setTimeout(resolve, 0));
const $ = (el, selector) => el.shadowRoot.querySelector(selector);

function mount(props = {}) {
  const el = createElement("c-expense-account-form", {
    is: ExpenseAccountForm
  });
  Object.assign(el, { label: "Add account", accountTypes: TYPES, ...props });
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

describe("c-expense-account-form", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
    jest.clearAllMocks();
  });

  it("draws the title and native fields, credit fields only for cards", async () => {
    const el = mount();
    expect($(el, ".head__title").textContent).toBe("Add account");
    expect($(el, "lightning-input")).toBeNull();
    expect($(el, '[data-field="creditLimit"]')).toBeNull();
    await type(el, "accountType", "Credit Card");
    expect($(el, '[data-field="creditLimit"]')).not.toBeNull();
  });

  it("validates the name and days before saving", async () => {
    const el = mount({ record: { accountType: "Credit Card" } });
    await type(el, "statementDay", "40");
    $(el, '[data-id="save"]').click();
    await flush();
    const errors = [...el.shadowRoot.querySelectorAll(".error")].map(
      (e) => e.textContent
    );
    expect(errors).toEqual([
      "Enter a name for the account.",
      "Enter a day from 1 to 31."
    ]);
    expect(saveAccount).not.toHaveBeenCalled();
  });

  it("saves with the Active switch and closes with the saved account", async () => {
    saveAccount.mockResolvedValue({ id: "a9", name: "HP Coral Credit Card" });
    const el = mount({ record: { accountType: "Credit Card" } });
    const closed = jest.fn();
    el.addEventListener("close", closed);
    await type(el, "name", "HP Coral Credit Card");
    await type(el, "creditLimit", "50000");
    const active = $(el, '[data-field="isActive"]');
    active.checked = false;
    active.dispatchEvent(new CustomEvent("change"));
    await flush();
    expect($(el, ".switch .help").textContent).toBe(
      "Hidden from new transactions, history kept"
    );
    $(el, '[data-id="save"]').click();
    await flush();

    expect(saveAccount).toHaveBeenCalledWith({
      account: expect.objectContaining({
        name: "HP Coral Credit Card",
        accountType: "Credit Card",
        creditLimit: 50000,
        isActive: false
      })
    });
    expect(closed.mock.calls[0][0].detail).toEqual({
      id: "a9",
      name: "HP Coral Credit Card"
    });
  });
});
