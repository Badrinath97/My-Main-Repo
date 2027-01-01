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
    const element = render({ activeFocus: "spent-no-credit" });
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

  it("shows spending not paid by credit card on the Spent tile", () => {
    const element = render({
      summary: {
        ...SUMMARY,
        totalBudget: null,
        spentExcludingCredit: 180,
        averageDailySpendExcludingCredit: 6
      }
    });
    const spent = element.shadowRoot.querySelector(".tile_spent");
    expect(spent.querySelector(".tile-value").textContent).toBe("$180");
    expect(spent.querySelector(".tile-hint").textContent).toBe("$6 / day");
    const credit = element.shadowRoot.querySelector(".tile_credit");
    expect(credit.querySelector(".tile-value").textContent).toBe("$1,078.82");

    const handler = jest.fn();
    element.addEventListener("focusselect", handler);
    spent.click();
    expect(handler.mock.calls[0][0].detail.focus).toBe("spent-no-credit");
  });

  describe("category tiles", () => {
    const WITH_TILE = {
      ...SUMMARY,
      separate: 105000,
      separateTiles: [
        {
          key: "Home-Salary",
          label: "Home-Salary",
          amount: 105000,
          iconName: "utility:home",
          color: "#0d9488"
        }
      ]
    };

    it("adds a tile after Saved & invested", () => {
      const element = render({ summary: WITH_TILE });
      const labels = [
        ...element.shadowRoot.querySelectorAll(".tile-label")
      ].map((l) => l.textContent);
      expect(labels).toEqual([
        "Income",
        "Spent",
        "Saved & invested",
        "Home-Salary",
        "On credit cards",
        "Left over"
      ]);
      const tile = element.shadowRoot.querySelector(".tile_separate");
      expect(tile.querySelector(".tile-value").textContent).toBe("$105,000");
      expect(tile.getAttribute("style")).toContain("#0d9488");
    });

    it("focuses on the tile when clicked", () => {
      const element = render({ summary: WITH_TILE });
      const handler = jest.fn();
      element.addEventListener("focusselect", handler);
      element.shadowRoot.querySelector(".tile_separate").click();
      expect(handler.mock.calls[0][0].detail.focus).toBe("tile:Home-Salary");
    });

    it("only shows tiles in the instance's scope", () => {
      const element = render({ summary: WITH_TILE, tileNames: [] });
      expect(element.shadowRoot.querySelector(".tile_separate")).toBeNull();
    });
  });

  describe("income hint", () => {
    const hint = (element) =>
      element.shadowRoot.querySelector(".tile_income .tile-hint").textContent;

    it("shows the month's salary under the income total", () => {
      const element = render({
        summary: {
          ...SUMMARY,
          incomeByCategory: [
            { key: "Refunds", label: "Refunds", amount: 50 },
            { key: "Salary", label: "Salary", amount: 500 }
          ]
        }
      });
      expect(hint(element)).toBe("Salary $500");
    });

    it("falls back to Money in without salary", () => {
      expect(hint(render())).toBe("Money in");
    });
  });

  describe("salary after category tiles and tag tiles", () => {
    const FULL = {
      ...SUMMARY,
      incomeByCategory: [{ key: "Salary", label: "Salary", amount: 1000 }],
      separate: 600,
      separateTiles: [
        { key: "Home-Salary", label: "Home-Salary", amount: 600 }
      ],
      spendingByTag: [{ key: "Bujji", label: "Bujji", amount: 75, count: 3 }]
    };
    const NO_BUDGET = { ...FULL, totalBudget: null };

    const spentRows = (element) =>
      [...element.shadowRoot.querySelectorAll(".tile_spent .tile-hint")].map(
        (h) => h.textContent
      );

    it("shows salary minus Home-Salary on a row below the daily average", () => {
      expect(spentRows(render({ summary: NO_BUDGET }))).toEqual([
        "$41.96 / day",
        "$400 after Home-Salary"
      ]);
    });

    it("keeps the row under the budget bar too", () => {
      expect(spentRows(render({ summary: FULL }))).toEqual([
        "63% of $2,000 budget",
        "$400 after Home-Salary"
      ]);
    });

    it("keeps only the daily average without salary or tiles", () => {
      const element = render({ summary: { ...SUMMARY, totalBudget: null } });
      expect(spentRows(element)).toEqual(["$41.96 / day"]);
    });

    it("adds a tile per tag with its spending, and focuses on click", () => {
      const element = render({ summary: FULL, tagTiles: ["bujji", "Trip"] });
      const tiles = element.shadowRoot.querySelectorAll(".tile_tag");
      expect(tiles.length).toBe(2);
      expect(tiles[0].querySelector(".tile-label").textContent).toBe("bujji");
      expect(tiles[0].querySelector(".tile-value").textContent).toBe("$75");
      expect(tiles[0].querySelector(".tile-hint").textContent).toBe(
        "Spent · 3 entries"
      );
      expect(tiles[1].querySelector(".tile-value").textContent).toBe("$0");

      const handler = jest.fn();
      element.addEventListener("focusselect", handler);
      tiles[0].click();
      expect(handler.mock.calls[0][0].detail.focus).toBe("tag:Bujji");
    });

    it("shows no tag tiles by default", () => {
      const element = render({ summary: FULL });
      expect(element.shadowRoot.querySelector(".tile_tag")).toBeNull();
    });
  });

  describe("other income row", () => {
    const rows = (element) =>
      [...element.shadowRoot.querySelectorAll(".tile_income .tile-hint")].map(
        (h) => h.textContent
      );

    it("shows income beyond salary on a second row", () => {
      const element = render({
        summary: {
          ...SUMMARY,
          incomeByCategory: [{ key: "Salary", label: "Salary", amount: 500 }]
        }
      });
      expect(rows(element)).toEqual(["Salary $500", "Other income $50"]);
    });

    it("has no second row when income is all salary or there is no salary", () => {
      const allSalary = render({
        summary: {
          ...SUMMARY,
          incomeByCategory: [{ key: "Salary", label: "Salary", amount: 550 }]
        }
      });
      expect(rows(allSalary)).toEqual(["Salary $550"]);
      expect(rows(render())).toEqual(["Money in"]);
    });
  });
});

describe("c-expense-month-summary left over", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  const netHints = (element) =>
    [...element.shadowRoot.querySelectorAll(".tile_net .tile-hint")].map(
      (h) => h.textContent
    );

  it("says how far over the month went, then the transaction count", () => {
    expect(netHints(render())).toEqual([
      "$5,708.82 more out than in",
      "4 transactions"
    ]);
  });

  it("says what a positive Left over means", () => {
    const element = render({ summary: { ...SUMMARY, income: 1000, net: 420 } });
    expect(netHints(element)[0]).toBe("Not yet spent or saved");
  });

  it("explains on hover what Left over and Spent include", () => {
    const element = render({
      summary: {
        ...SUMMARY,
        separateTiles: [{ key: "Home-Salary", label: "Home-Salary", amount: 1 }]
      }
    });
    const net = element.shadowRoot.querySelector(".tile_net").title;
    expect(net).toContain("credit cards included");
    expect(net).toContain("− Home-Salary");
    expect(net).toContain("Click to show everything");
    expect(element.shadowRoot.querySelector(".tile_spent").title).toContain(
      "Credit card spending is on its own tile"
    );
  });
});

describe("c-expense-month-summary share of salary", () => {
  afterEach(() => {
    while (document.body.firstChild) {
      document.body.removeChild(document.body.firstChild);
    }
  });

  // Income 1000 = salary 800 + other 200; spent 300 of which 100 on card;
  // saved 150; Home-Salary 250; left over 1000 - 300 - 150 - 250 = 300.
  const MONTH = {
    income: 1000,
    incomeByCategory: [{ key: "Salary", label: "Salary", amount: 800 }],
    spent: 300,
    spentExcludingCredit: 200,
    creditSpent: 100,
    saved: 150,
    separate: 250,
    separateTiles: [
      {
        key: "Home-Salary",
        label: "Home-Salary",
        amount: 250,
        color: "#0d9488"
      }
    ],
    net: 300,
    transactionCount: 9
  };

  const badge = (element, cls) =>
    element.shadowRoot.querySelector(`.${cls} .tile-share`)?.textContent;

  it("shows each tile's share of the salary", () => {
    const element = render({ summary: MONTH });
    expect(badge(element, "tile_spent")).toBe("25%");
    expect(badge(element, "tile_saved")).toBe("19%");
    expect(badge(element, "tile_separate")).toBe("31%");
    expect(badge(element, "tile_credit")).toBe("13%");
    expect(badge(element, "tile_net")).toBe("38%");
    expect(badge(element, "tile_income")).toBeUndefined();
    expect(
      element.shadowRoot.querySelector(".tile_spent .tile-share").title
    ).toBe("25% of salary ($800)");
  });

  it("falls back to income without salary and hides badges for zero", () => {
    const element = render({
      summary: { ...MONTH, incomeByCategory: [], saved: 0 }
    });
    expect(badge(element, "tile_spent")).toBe("20%");
    expect(badge(element, "tile_saved")).toBeUndefined();
  });

  const legend = (element) =>
    [...element.shadowRoot.querySelectorAll(".alloc-item")].map((li) => [
      li.querySelector(".alloc-name").textContent,
      li.querySelector(".alloc-pct").textContent
    ]);

  it("gives every part as a share of the salary, matching the badges", () => {
    const element = render({ summary: MONTH });
    expect(legend(element)).toEqual([
      ["Spent", "25%"],
      ["Credit card spending", "13%"],
      ["Saved & invested", "19%"],
      ["Home-Salary", "31%"],
      ["Left over", "38%"]
    ]);
    const shadow = element.shadowRoot;
    expect(shadow.querySelector(".alloc-title").textContent).toBe(
      "Where your salary went"
    );
    expect(shadow.querySelector(".alloc-sub").textContent).toBe(
      "Salary $800 + other income $200 = $1,000 in"
    );
    expect(shadow.querySelector(".alloc-total").textContent).toBe(
      "Total out $700 · 88% of salary"
    );
    const note = shadow.querySelector(".alloc-note");
    expect(note.textContent).toBe("$300 left");
    expect(note.className).toContain("alloc-note_ok");
    expect(shadow.querySelector(".alloc-over")).toBeNull();
    // Only the salary line: the bar ends exactly at all income.
    const marks = shadow.querySelectorAll(".alloc-mark");
    expect(marks).toHaveLength(1);
    expect(marks[0].style.left).toBe("80%");
  });

  it("stripes only the shortfall and never lists an Over salary row", () => {
    // Out 1,100 vs salary 800 and income 1,000: short by 100.
    const element = render({
      summary: { ...MONTH, saved: 550, net: -100 }
    });
    const shadow = element.shadowRoot;
    const names = legend(element).map((r) => r[0]);
    expect(names).not.toContain("Over salary");
    expect(names).not.toContain("Left over");
    expect(shadow.querySelector(".alloc-total").textContent).toBe(
      "Total out $1,100 · 138% of salary"
    );
    const note = shadow.querySelector(".alloc-note");
    expect(note.textContent).toBe("$100 short");
    expect(note.className).toContain("alloc-note_over");
    // Lines at salary (800) and all income (1,000) on an 1,100 bar; the
    // stripes start where income ends.
    expect(shadow.querySelectorAll(".alloc-mark")).toHaveLength(2);
    expect(
      parseFloat(shadow.querySelector(".alloc-over").style.left)
    ).toBeCloseTo(90.909, 2);
  });

  it("notes when other income covers the overspend on salary", () => {
    // Out 900 vs salary 800, income 1,000.
    const element = render({
      summary: { ...MONTH, saved: 350, net: 100 }
    });
    const note = element.shadowRoot.querySelector(".alloc-note");
    expect(note.textContent).toBe("$100 over salary, covered by other income");
    expect(note.className).toContain("alloc-note_warn");
    expect(element.shadowRoot.querySelector(".alloc-over")).toBeNull();
  });
});
