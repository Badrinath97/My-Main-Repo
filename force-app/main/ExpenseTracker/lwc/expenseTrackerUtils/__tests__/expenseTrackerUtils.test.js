import {
  FOCUS,
  barStyle,
  clampPercent,
  formatCurrency,
  formatDayParts,
  formatMonthLabel,
  isAllowed,
  isIsoInMonth,
  monthBounds,
  parseList,
  reduceErrors,
  scopeConfig,
  separateCategories,
  shiftMonth,
  summaryTileNames,
  tagFocus,
  tagOfFocus,
  tileFocus,
  tileOfFocus,
  toIsoDate,
  toOptions,
  typesForFocus
} from "c/expenseTrackerUtils";

const CONFIG = {
  transactionTypes: [
    { value: "Expense", label: "Expense", kind: "spent" },
    { value: "Income", label: "Income", kind: "income" },
    { value: "Investment", label: "Investment", kind: "saved" }
  ],
  categories: [
    { value: "Food", label: "Food", appliesTo: ["Expense"] },
    { value: "Salary", label: "Salary", appliesTo: ["Income"] },
    { value: "Misc", label: "Misc", appliesTo: [] }
  ],
  paymentMethods: [
    { value: "Cash", label: "Cash" },
    { value: "Credit Card", label: "Credit Card", isCredit: true }
  ]
};

describe("c-expense-tracker-utils", () => {
  it("parses comma-separated lists", () => {
    expect(parseList(" Expense, Income ,, ")).toEqual(["Expense", "Income"]);
    expect(parseList(["a", "", null, "b"])).toEqual(["a", "b"]);
    expect(parseList(undefined)).toEqual([]);
  });

  it("treats an empty restriction as allow-all", () => {
    expect(isAllowed([], "x")).toBe(true);
    expect(isAllowed(undefined, "x")).toBe(true);
    expect(isAllowed(["a"], "x")).toBe(false);
    expect(isAllowed(["a"], "a")).toBe(true);
  });

  it("builds combobox options with an optional first entry", () => {
    expect(toOptions([{ label: "A", value: "a", extra: 1 }], "All")).toEqual([
      { label: "All", value: "" },
      { label: "A", value: "a" }
    ]);
  });

  it("maps a focus to transaction types", () => {
    expect(typesForFocus(CONFIG, FOCUS.SPENT)).toEqual(["Expense"]);
    expect(typesForFocus(CONFIG, FOCUS.SAVED)).toEqual(["Investment"]);
    expect(typesForFocus(CONFIG, FOCUS.CREDIT)).toEqual([]);
    expect(typesForFocus(undefined, FOCUS.SPENT)).toEqual([]);
  });

  it("scopes configuration to allowed types and methods", () => {
    const scoped = scopeConfig(CONFIG, ["Expense"], ["Credit Card"]);
    expect(scoped.transactionTypes.map((t) => t.value)).toEqual(["Expense"]);
    expect(scoped.paymentMethods.map((m) => m.value)).toEqual(["Credit Card"]);
    expect(scoped.categories.map((c) => c.value)).toEqual(["Food", "Misc"]);
    expect(scopeConfig(CONFIG, [], []).categories).toHaveLength(3);
    expect(scopeConfig(undefined, [], [])).toBeUndefined();
  });

  it("formats currency without trailing zeros on whole amounts", () => {
    expect(formatCurrency(2000, "USD")).toBe("$2,000");
    expect(formatCurrency(1078.82, "USD")).toBe("$1,078.82");
    expect(formatCurrency(undefined, "USD")).toBe("$0");
    // An invalid code falls back to a plain number instead of throwing.
    expect(formatCurrency(5, "NOT-A-CODE")).toBe("5");
  });

  it("builds bar styles clamped to 0-100", () => {
    expect(clampPercent(150)).toBe(100);
    expect(clampPercent(-5)).toBe(0);
    expect(barStyle(40, "#fff")).toBe("width: 40%; background: #fff;");
    expect(barStyle(40)).toBe("width: 40%;");
  });

  it("moves between months across year boundaries", () => {
    expect(shiftMonth(2026, 1, -1)).toEqual({ year: 2025, month: 12 });
    expect(shiftMonth(2026, 12, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth(2026, 9, 0)).toEqual({ year: 2026, month: 9 });
  });

  it("works with ISO dates without timezone shifts", () => {
    expect(toIsoDate(new Date(2026, 8, 7))).toBe("2026-09-07");
    expect(monthBounds(2028, 2)).toEqual({
      start: "2028-02-01",
      end: "2028-02-29"
    });
    expect(isIsoInMonth("2026-09-30", 2026, 9)).toBe(true);
    expect(isIsoInMonth("2026-10-01", 2026, 9)).toBe(false);
    expect(formatMonthLabel(2026, 9)).toBe("September 2026");
    const parts = formatDayParts("2026-09-07");
    expect(parts.day).toBe("07");
    expect(parts.weekday).toBe("Mon");
    expect(parts.full).toContain("September");
  });

  it("reduces Apex and JS errors to one message", () => {
    expect(reduceErrors({ body: { message: "Apex says no" } })).toBe(
      "Apex says no"
    );
    expect(
      reduceErrors([new Error("one"), { body: [{ message: "two" }] }])
    ).toBe("one, two");
    expect(
      reduceErrors({
        body: { fieldErrors: { Amount__c: [{ message: "bad" }] } }
      })
    ).toBe("bad");
    expect(reduceErrors({ statusText: "Offline" })).toBe("Offline");
  });
});

describe("summary tile helpers", () => {
  const TILE_CONFIG = {
    categories: [
      { value: "Food" },
      { value: "Home", summaryTile: "Home-Salary" },
      { value: "Parents", summaryTile: "Home-Salary" },
      { value: "Charity", summaryTile: "Giving" }
    ]
  };

  it("round-trips a tile focus", () => {
    expect(tileFocus("Home-Salary")).toBe("tile:Home-Salary");
    expect(tileOfFocus("tile:Home-Salary")).toBe("Home-Salary");
    expect(tileOfFocus("spent")).toBeNull();
    expect(tileOfFocus(undefined)).toBeNull();
  });

  it("finds tile categories and names", () => {
    expect(separateCategories(TILE_CONFIG)).toEqual([
      "Home",
      "Parents",
      "Charity"
    ]);
    expect(separateCategories(TILE_CONFIG, "Home-Salary")).toEqual([
      "Home",
      "Parents"
    ]);
    expect(summaryTileNames(TILE_CONFIG)).toEqual(["Home-Salary", "Giving"]);
    expect(summaryTileNames(undefined)).toEqual([]);
  });
});

describe("tag tile helpers", () => {
  it("round-trips a tag focus", () => {
    expect(tagFocus("Bujji")).toBe("tag:Bujji");
    expect(tagOfFocus("tag:Bujji")).toBe("Bujji");
    expect(tagOfFocus("tile:Home-Salary")).toBeNull();
    expect(tagOfFocus(null)).toBeNull();
  });
});
