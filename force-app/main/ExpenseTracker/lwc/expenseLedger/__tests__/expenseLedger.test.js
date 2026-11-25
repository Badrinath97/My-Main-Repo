import { createElement } from "lwc";
import ExpenseLedger from "c/expenseLedger";

const CONFIG = {
  transactionTypes: [
    {
      value: "Expense",
      label: "Expense",
      iconName: "utility:cart",
      color: "#e11d48"
    },
    {
      value: "Income",
      label: "Income",
      iconName: "utility:moneybag",
      color: "#16a34a"
    }
  ],
  categories: [
    {
      value: "Groceries",
      label: "Groceries",
      iconName: "utility:cart",
      color: "#22c55e"
    }
  ],
  paymentMethods: [
    { value: "Credit Card", label: "Credit Card", color: "#e11d48" }
  ]
};

const DAYS = [
  {
    transactionDate: "2026-09-02",
    income: 550,
    spent: 180,
    saved: 0,
    transferred: 0,
    transactions: [
      {
        id: "t1",
        description: "Shares Dividend",
        amount: 550,
        transactionType: "Income",
        kind: "income"
      },
      {
        id: "t2",
        description: "Eggs (1 Tray)",
        amount: 180,
        transactionType: "Expense",
        category: "Groceries",
        paymentMethod: "Credit Card",
        accountId: "a1",
        accountName: "Platinum CC",
        isCredit: true,
        tag: "Bujji",
        kind: "spent"
      }
    ]
  }
];

function render() {
  const element = createElement("c-expense-ledger", { is: ExpenseLedger });
  element.days = DAYS;
  element.config = CONFIG;
  element.currencyCode = "USD";
  document.body.appendChild(element);
  return element;
}

describe("c-expense-ledger", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("renders one group per date with totals and rows", () => {
    const element = render();
    const days = element.shadowRoot.querySelectorAll("section.day");
    expect(days).toHaveLength(1);
    expect(element.shadowRoot.querySelector(".day-num").textContent).toBe("02");

    const totals = [...element.shadowRoot.querySelectorAll(".total")].map(
      (t) => t.textContent
    );
    expect(totals).toEqual(["Spent $180", "In $550"]);

    const amounts = [...element.shadowRoot.querySelectorAll(".row-amount")].map(
      (a) => a.textContent
    );
    expect(amounts).toEqual(["+$550", "$180"]);
  });

  it("shows category, payment method, account and tag chips", () => {
    const element = render();
    const chips = [
      ...element.shadowRoot
        .querySelectorAll("li.row")[1]
        .querySelectorAll(".chip")
    ].map((c) => c.textContent.trim());
    expect(chips).toEqual([
      "Groceries",
      "Credit Card",
      "Platinum CC",
      "# Bujji"
    ]);
  });

  it("fires edit, chipselect and addforday events", () => {
    const element = render();
    const edit = jest.fn();
    const chip = jest.fn();
    const add = jest.fn();
    element.addEventListener("edit", edit);
    element.addEventListener("chipselect", chip);
    element.addEventListener("addforday", add);

    element.shadowRoot.querySelectorAll(".row-desc")[1].click();
    expect(edit.mock.calls[0][0].detail).toEqual({ id: "t2" });

    const tagChip = [...element.shadowRoot.querySelectorAll(".chip")].find(
      (c) => c.dataset.dimension === "tag"
    );
    tagChip.click();
    expect(chip.mock.calls[0][0].detail).toEqual({
      dimension: "tag",
      key: "Bujji"
    });

    element.shadowRoot.querySelector(".gloss_plus").click();
    expect(add.mock.calls[0][0].detail).toEqual({ date: "2026-09-02" });
  });

  it("turns menu selections into events", () => {
    const element = render();
    const handler = jest.fn();
    element.addEventListener("delete", handler);
    const menu = element.shadowRoot.querySelector("lightning-button-menu");
    menu.dispatchEvent(
      new CustomEvent("select", { detail: { value: "delete" } })
    );
    expect(handler.mock.calls[0][0].detail).toEqual({ id: "t1" });
  });
});
