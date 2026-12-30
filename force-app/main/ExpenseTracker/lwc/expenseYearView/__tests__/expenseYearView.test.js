import { createElement } from "lwc";
import ExpenseYearView from "c/expenseYearView";

function yearData() {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    income: 0,
    spent: 0,
    saved: 0,
    net: 0
  }));
  months[8] = {
    month: 9,
    income: 50000,
    spent: 20000,
    saved: 5000,
    net: 25000
  };
  return {
    year: 2026,
    months,
    income: 50000,
    spent: 20000,
    saved: 5000,
    net: 25000
  };
}

describe("c-expense-year-view", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("renders twelve columns scaled to the largest value", () => {
    const element = createElement("c-expense-year-view", {
      is: ExpenseYearView
    });
    Object.assign(element, {
      yearData: yearData(),
      currencyCode: "USD",
      activeMonth: 9
    });
    document.body.appendChild(element);

    const columns = element.shadowRoot.querySelectorAll(".column");
    expect(columns).toHaveLength(12);
    expect(columns[8].className).toContain("column_active");
    const bars = columns[8].querySelectorAll(".bar");
    expect(bars[0].style.height).toBe("100%");
    expect(bars[1].style.height).toBe("40%");
  });

  it("fires monthselect from the chart and the table", () => {
    const element = createElement("c-expense-year-view", {
      is: ExpenseYearView
    });
    element.yearData = yearData();
    document.body.appendChild(element);
    const handler = jest.fn();
    element.addEventListener("monthselect", handler);

    element.shadowRoot.querySelectorAll(".column")[8].click();
    element.shadowRoot.querySelectorAll("button.table-row")[0].click();

    expect(handler.mock.calls.map((c) => c[0].detail)).toEqual([
      { year: 2026, month: 9 },
      { year: 2026, month: 1 }
    ]);
  });
});

describe("c-expense-year-view tiles and empty months", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  it("adds hints to the year tiles and dims months without data", () => {
    const element = createElement("c-expense-year-view", {
      is: ExpenseYearView
    });
    Object.assign(element, { yearData: yearData(), currencyCode: "USD" });
    document.body.appendChild(element);

    const hints = [...element.shadowRoot.querySelectorAll(".total-hint")].map(
      (h) => h.textContent
    );
    expect(hints).toEqual([
      "$50,000 / month on average",
      "Credit cards included",
      "10% of income",
      "50% of income"
    ]);
    const rows = element.shadowRoot.querySelectorAll("button.table-row");
    expect(rows[0].className).toContain("table-row_empty");
    expect(rows[8].className).not.toContain("table-row_empty");
    expect(element.shadowRoot.querySelectorAll(".column")[8].title).toContain(
      "Left over $25,000"
    );
  });
});
