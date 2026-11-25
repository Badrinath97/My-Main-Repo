import { createElement } from "lwc";
import ExpenseCreditSplit from "c/expenseCreditSplit";

const BUCKETS = [
  { key: "a1", label: "Amazon Credit Card", amount: 3000, count: 4 },
  { key: "a2", label: "Platinum Credit Card", amount: 1000, count: 1 },
  { key: null, label: "Card not specified", amount: 500, count: 2 }
];

const ACCOUNTS = [
  {
    id: "a1",
    name: "Amazon Credit Card",
    isCredit: true,
    isActive: true,
    outstanding: 5000,
    creditLimit: 50000,
    utilisationPercent: 10,
    nextDueDate: "2026-10-05"
  },
  {
    id: "a2",
    name: "Platinum Credit Card",
    isCredit: true,
    isActive: true,
    outstanding: 1000
  },
  {
    id: "a3",
    name: "HP Coral Credit Card",
    isCredit: true,
    isActive: true,
    outstanding: 2500
  },
  { id: "a4", name: "Old card", isCredit: true, isActive: false },
  { id: "b1", name: "HDFC Savings", isCredit: false, isActive: true }
];

function render(props = {}) {
  const el = createElement("c-expense-credit-split", {
    is: ExpenseCreditSplit
  });
  Object.assign(el, {
    buckets: BUCKETS,
    accounts: ACCOUNTS,
    currencyCode: "INR",
    monthLabel: "September 2026",
    ...props
  });
  document.body.appendChild(el);
  return el;
}

describe("c-expense-credit-split", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("lists active cards by spend, with unknown card last", () => {
    const el = render();
    const labels = [...el.shadowRoot.querySelectorAll(".row-label")].map(
      (n) => n.textContent
    );
    expect(labels).toEqual([
      "Amazon Credit Card",
      "Platinum Credit Card",
      "HP Coral Credit Card",
      "Card not specified"
    ]);
  });

  it("totals month spend and amount to repay", () => {
    const el = render();
    const totals = [...el.shadowRoot.querySelectorAll(".total .amount")].map(
      (n) => n.textContent.replace(/\D/g, "")
    );
    expect(totals).toEqual(["4500", "8500"]);
  });

  it("fires select with the card, and null when the active card is clicked", () => {
    const el = render({ activeAccountId: "a2" });
    const handler = jest.fn();
    el.addEventListener("select", handler);
    el.shadowRoot.querySelector('button[data-id="a1"]').click();
    el.shadowRoot.querySelector('button[data-id="a2"]').click();
    expect(handler.mock.calls[0][0].detail).toEqual({ accountId: "a1" });
    expect(handler.mock.calls[1][0].detail).toEqual({ accountId: null });
  });

  it("shows an empty message without cards or spend", () => {
    const el = render({ buckets: [], accounts: [] });
    expect(el.shadowRoot.querySelector(".empty")).not.toBeNull();
  });
});
