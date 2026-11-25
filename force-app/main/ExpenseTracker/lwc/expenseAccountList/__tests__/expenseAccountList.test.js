import { createElement } from "lwc";
import ExpenseAccountList from "c/expenseAccountList";

const ACCOUNTS = [
  {
    id: "a1",
    name: "Platinum CC",
    accountType: "Credit Card",
    isCredit: true,
    isActive: true,
    creditLimit: 20000,
    outstanding: 15000,
    availableCredit: 5000,
    utilisationPercent: 75,
    monthOutflow: 3078.82,
    monthInflow: 0,
    nextDueDate: "2026-12-05"
  },
  {
    id: "a2",
    name: "Savings Fund",
    accountType: "Savings",
    isSavings: true,
    isActive: true,
    balance: 24921,
    monthInflow: 666.86,
    monthOutflow: 5295.2
  },
  {
    id: "a3",
    name: "Old Wallet",
    accountType: "Wallet",
    isActive: false,
    balance: 10,
    monthInflow: 0,
    monthOutflow: 0
  }
];

function render(accounts = ACCOUNTS) {
  const element = createElement("c-expense-account-list", {
    is: ExpenseAccountList
  });
  Object.assign(element, {
    accounts,
    currencyCode: "USD",
    monthLabel: "September 2026"
  });
  document.body.appendChild(element);
  return element;
}

describe("c-expense-account-list", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("groups accounts by behaviour", () => {
    const element = render();
    const titles = [
      ...element.shadowRoot.querySelectorAll(".group .section-title")
    ].map((t) => t.textContent.trim());
    expect(titles).toEqual([
      "Credit cards",
      "Savings & investments",
      "Bank & cash"
    ]);
  });

  it("shows credit utilisation with a warning colour", () => {
    const element = render();
    const card = element.shadowRoot.querySelector(".card");
    expect(card.querySelector(".headline").textContent).toBe("$15,000");
    expect(card.querySelector(".fill").className).toContain("fill_over");
    expect(card.querySelector(".bar-label").textContent).toBe(
      "75% of $20,000 limit used"
    );
  });

  it("dims inactive accounts and leaves them out of totals", () => {
    const element = render();
    const inactive = element.shadowRoot.querySelectorAll(".card_inactive");
    expect(inactive).toHaveLength(1);
    const totals = [
      ...element.shadowRoot.querySelectorAll(".group-total .amount")
    ].map((t) => t.textContent);
    expect(totals[2]).toBe("$0");
  });

  it("fires add, select and menu events", () => {
    const element = render();
    const add = jest.fn();
    const select = jest.fn();
    const edit = jest.fn();
    element.addEventListener("add", add);
    element.addEventListener("select", select);
    element.addEventListener("edit", edit);

    element.shadowRoot.querySelector('[data-id="add-account"]').click();
    element.shadowRoot.querySelector(".card-name").click();
    element.shadowRoot
      .querySelector("lightning-button-menu")
      .dispatchEvent(new CustomEvent("select", { detail: { value: "edit" } }));

    expect(add).toHaveBeenCalled();
    expect(select.mock.calls[0][0].detail).toEqual({ id: "a1" });
    expect(edit.mock.calls[0][0].detail).toEqual({ id: "a1" });
  });

  it("shows an empty state without accounts", () => {
    const element = render([]);
    expect(element.shadowRoot.querySelector(".empty")).not.toBeNull();
  });
});
