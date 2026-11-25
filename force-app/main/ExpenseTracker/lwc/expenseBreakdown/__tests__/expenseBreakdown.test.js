import { createElement } from "lwc";
import ExpenseBreakdown from "c/expenseBreakdown";

const BUCKETS = [
  {
    key: "Food",
    label: "Food",
    amount: 150,
    count: 2,
    percent: 60,
    budget: 100,
    budgetPercent: 150,
    isOverBudget: true,
    color: "#f97316"
  },
  {
    key: "Fuel",
    label: "Fuel",
    amount: 100,
    count: 1,
    percent: 40,
    color: "#ef4444"
  },
  { key: null, label: "No account", amount: 5, count: 1, percent: 2 }
];

function render(props = {}) {
  const element = createElement("c-expense-breakdown", {
    is: ExpenseBreakdown
  });
  Object.assign(element, {
    title: "Spending by category",
    buckets: BUCKETS,
    dimension: "category",
    focus: "spent",
    currencyCode: "USD",
    ...props
  });
  document.body.appendChild(element);
  return element;
}

describe("c-expense-breakdown", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("renders rows with amounts and the total", () => {
    const element = render();
    const labels = [...element.shadowRoot.querySelectorAll(".row-label")].map(
      (l) => l.textContent
    );
    expect(labels).toEqual(["Food", "Fuel", "No account"]);
    expect(element.shadowRoot.querySelector(".panel-total").textContent).toBe(
      "$255"
    );
  });

  it("shows budget progress when enabled", () => {
    const element = render({ showBudget: true });
    const first = element.shadowRoot.querySelector(".row");
    expect(first.querySelector(".row-meta").textContent).toContain(
      "150% of $100"
    );
    expect(first.querySelector(".fill").className).toContain("fill_over");
    expect(first.querySelector(".pill_over")).not.toBeNull();
  });

  it("fires select for selectable rows only", () => {
    const element = render();
    const handler = jest.fn();
    element.addEventListener("select", handler);
    const rows = element.shadowRoot.querySelectorAll(".row");
    rows[0].click();
    rows[2].click(); // no key: not selectable
    expect(handler).toHaveBeenCalledTimes(1);
    expect(handler.mock.calls[0][0].detail).toEqual({
      dimension: "category",
      key: "Food",
      focus: "spent",
      label: "Food"
    });
  });

  it("collapses long lists behind a toggle", async () => {
    const element = render({ maxItems: 2 });
    expect(element.shadowRoot.querySelectorAll(".row")).toHaveLength(2);
    element.shadowRoot.querySelector(".toggle").click();
    await Promise.resolve();
    expect(element.shadowRoot.querySelectorAll(".row")).toHaveLength(3);
  });

  it("shows the empty message without buckets", () => {
    const element = render({ buckets: [], emptyMessage: "Nothing here" });
    expect(element.shadowRoot.querySelector(".empty").textContent).toBe(
      "Nothing here"
    );
  });
});
