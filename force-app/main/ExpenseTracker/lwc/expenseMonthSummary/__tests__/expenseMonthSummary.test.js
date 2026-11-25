import { createElement } from "lwc";
import ExpenseMonthSummary from "c/expenseMonthSummary";

const SUMMARY = {
  income: 550,
  spent: 1258.82,
  saved: 5000,
  net: -5708.82,
  creditSpent: 1078.82,
  averageDailySpend: 41.96,
  totalBudget: 2000,
  transactionCount: 4
};

function render(props = {}) {
  const element = createElement("c-expense-month-summary", {
    is: ExpenseMonthSummary
  });
  Object.assign(element, { summary: SUMMARY, currencyCode: "USD", ...props });
  document.body.appendChild(element);
  return element;
}

describe("c-expense-month-summary", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("renders a tile per total", () => {
    const element = render();
    const values = [...element.shadowRoot.querySelectorAll(".tile-value")].map(
      (v) => v.textContent
    );
    expect(values).toEqual([
      "$550",
      "$1,258.82",
      "$5,000",
      "$1,078.82",
      "-$5,708.82"
    ]);
    expect(
      element.shadowRoot.querySelector(".tile_net .tile-value").className
    ).toContain("amount_negative");
  });

  it("shows budget progress on the spent tile", () => {
    const element = render();
    const spent = element.shadowRoot.querySelector(".tile_spent");
    expect(spent.querySelector(".tile-hint").textContent).toBe(
      "63% of $2,000 budget"
    );
  });

  it("toggles the focus when a tile is clicked", () => {
    const element = render({ activeFocus: "spent" });
    const handler = jest.fn();
    element.addEventListener("focusselect", handler);

    element.shadowRoot.querySelector(".tile_income").click();
    element.shadowRoot.querySelector(".tile_spent").click();
    element.shadowRoot.querySelector(".tile_net").click();

    expect(handler.mock.calls.map((c) => c[0].detail.focus)).toEqual([
      "income",
      "",
      ""
    ]);
    expect(
      element.shadowRoot
        .querySelector(".tile_spent")
        .getAttribute("aria-pressed")
    ).toBe("true");
  });
});
