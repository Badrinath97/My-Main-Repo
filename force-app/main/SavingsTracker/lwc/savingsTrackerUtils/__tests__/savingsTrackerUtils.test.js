import {
  addMonths,
  breakdown,
  categoryIcon,
  compareMonths,
  daysLeftInMonth,
  depositTotal,
  formatMoney,
  formatMoneyShort,
  goalStatus,
  goalStreak,
  jarBreakdown,
  jarCounts,
  monthKey,
  monthLabel,
  niceCeiling,
  noteCount,
  parseIsoDate,
  progressPercent,
  reduceErrors,
  savingPace,
  splitIntoNotes,
  takeFromJar,
  toIsoDate
} from "c/savingsTrackerUtils";

const DEC_21 = { year: 2026, month: 12, day: 21 };
const DEC = { year: 2026, month: 12 };

describe("notes", () => {
  it("adds up notes and coins", () => {
    const deposit = { notes500: 4, notes200: 2, notes100: 3, coins: 25 };
    expect(depositTotal(deposit)).toBe(2725);
    expect(noteCount(deposit)).toBe(9);
    expect(depositTotal({})).toBe(0);
    expect(depositTotal({ notes500: "2", notes10: null })).toBe(1000);
  });

  it("totals notes across deposits per denomination, coins last", () => {
    const rows = breakdown([
      { notes500: 2, notes10: 1, coins: 5 },
      { notes500: 1, notes50: 3, coins: 7 }
    ]);
    expect(rows.map((r) => [r.key, r.count, r.amount])).toEqual([
      ["notes500", 3, 1500],
      ["notes50", 3, 150],
      ["notes10", 1, 10],
      ["coins", null, 12]
    ]);
    expect(breakdown([])).toEqual([]);
  });

  it("splits an amount into the fewest notes", () => {
    expect(splitIntoNotes(2785)).toEqual({
      notes500: 5,
      notes200: 1,
      notes100: 0,
      notes50: 1,
      notes20: 1,
      notes10: 1,
      coins: 5
    });
    expect(depositTotal(splitIntoNotes(12345))).toBe(12345);
    expect(splitIntoNotes(-50).coins).toBe(0);
  });
});

describe("dates and months", () => {
  it("parses only real dates", () => {
    expect(parseIsoDate("2026-12-21")).toEqual(DEC_21);
    expect(parseIsoDate("2026-02-29")).toBeNull();
    expect(parseIsoDate("2028-02-29")).toEqual({
      year: 2028,
      month: 2,
      day: 29
    });
    expect(parseIsoDate("")).toBeNull();
    expect(toIsoDate({ year: 2026, month: 3 })).toBe("2026-03-01");
  });

  it("moves across year boundaries", () => {
    expect(addMonths(DEC, 1)).toEqual({ year: 2027, month: 1 });
    expect(addMonths({ year: 2026, month: 1 }, -1)).toEqual({
      year: 2025,
      month: 12
    });
    expect(addMonths(DEC, -24)).toEqual({ year: 2024, month: 12 });
    expect(compareMonths(DEC, { year: 2027, month: 1 })).toBe(-1);
    expect(compareMonths(DEC, DEC_21)).toBe(0);
    expect(monthKey(DEC)).toBe("2026-12");
    expect(monthLabel(DEC)).toBe("December 2026");
  });

  it("counts today among the days left", () => {
    expect(daysLeftInMonth(DEC_21)).toBe(11);
    expect(daysLeftInMonth({ year: 2026, month: 12, day: 31 })).toBe(1);
  });
});

describe("goal progress", () => {
  it("works out the percent, or null with no goal", () => {
    expect(progressPercent(6400, 10000)).toBe(64);
    expect(progressPercent(12000, 10000)).toBe(120);
    expect(progressPercent(500, null)).toBeNull();
    expect(progressPercent(500, 0)).toBeNull();
  });

  it("knows where a month stands", () => {
    const goal = { saved: 4000, target: 10000 };
    expect(goalStatus(goal, DEC, DEC_21)).toBe("active");
    expect(goalStatus(goal, { year: 2026, month: 11 }, DEC_21)).toBe("missed");
    expect(goalStatus(goal, { year: 2027, month: 1 }, DEC_21)).toBe("upcoming");
    expect(goalStatus({ saved: 10000, target: 10000 }, DEC, DEC_21)).toBe(
      "reached"
    );
    expect(goalStatus({ saved: 10, target: null }, DEC, DEC_21)).toBe("none");
  });

  it("spreads what is left over the remaining days", () => {
    expect(savingPace({ saved: 4500, target: 10000 }, DEC, DEC_21)).toEqual({
      remaining: 5500,
      daysLeft: 11,
      perDay: 500,
      perWeek: 3500
    });
    const past = savingPace(
      { saved: 1, target: 10 },
      { year: 2026, month: 1 },
      DEC_21
    );
    expect(past.daysLeft).toBe(0);
    expect(past.perDay).toBe(0);
    expect(
      savingPace({ saved: 0, target: 3100 }, { year: 2027, month: 1 }, DEC_21)
        .perDay
    ).toBe(100);
  });

  it("counts the goal streak without breaking it early in the month", () => {
    const byKey = new Map([
      ["2026-09", { saved: 50, target: 100 }],
      ["2026-10", { saved: 100, target: 100 }],
      ["2026-11", { saved: 150, target: 100 }],
      ["2026-12", { saved: 10, target: 100 }]
    ]);
    expect(goalStreak(byKey, DEC_21)).toBe(2);
    byKey.set("2026-12", { saved: 100, target: 100 });
    expect(goalStreak(byKey, DEC_21)).toBe(3);
    expect(goalStreak(new Map(), DEC_21)).toBe(0);
  });
});

describe("formatting", () => {
  it("formats rupees with Indian grouping", () => {
    expect(formatMoney(150000)).toBe("₹1,50,000");
    expect(formatMoney(12.5)).toBe("₹12.5");
    expect(formatMoney(5, "NOT-A-CODE")).toBe("₹5");
    expect(formatMoneyShort(8000)).toMatch(/^₹8(\.0)?K$/i);
  });

  it("rounds the chart scale up to a round number", () => {
    expect(niceCeiling(0)).toBe(0);
    expect(niceCeiling(8200)).toBe(10000);
    expect(niceCeiling(12000)).toBe(20000);
    expect(niceCeiling(2400)).toBe(2500);
    expect(niceCeiling(5000)).toBe(5000);
  });

  it("reads Apex and JS errors", () => {
    expect(reduceErrors({ body: { message: "Nope" } })).toBe("Nope");
    expect(reduceErrors([{ body: [{ message: "A" }, { message: "B" }] }])).toBe(
      "A, B"
    );
    expect(reduceErrors(new Error("Boom"))).toBe("Boom");
    expect(reduceErrors(undefined)).toBe("Something went wrong.");
  });
});

describe("the jar, net of withdrawals", () => {
  const records = [
    { id: "d1", notes500: 4, notes100: 3, coins: 25 },
    { id: "d2", notes500: 2, notes10: 1 },
    { id: "w1", isWithdrawal: true, notes500: 3, coins: 5 }
  ];

  it("adds deposits and takes withdrawals away", () => {
    expect(jarCounts(records)).toEqual({
      notes500: 3,
      notes200: 0,
      notes100: 3,
      notes50: 0,
      notes20: 0,
      notes10: 1,
      coins: 20
    });
    // Leaving the withdrawal out (as when editing it) puts its notes back.
    expect(jarCounts(records, "w1").notes500).toBe(6);
    expect(
      jarBreakdown(records).map((r) => [r.label, r.count, r.amount])
    ).toEqual([
      ["₹500", 3, 1500],
      ["₹100", 3, 300],
      ["₹10", 1, 10],
      ["Coins", null, 20]
    ]);
  });

  it("takes an amount out using only the notes in the jar", () => {
    const jar = jarCounts(records);
    // No ₹200 notes: ₹1,800 is 3 x 500 + 3 x 100.
    expect(takeFromJar(1800, jar)).toMatchObject({
      notes500: 3,
      notes100: 3,
      coins: 0
    });
    expect(takeFromJar(1815, jar)).toMatchObject({ notes10: 1, coins: 5 });
    expect(takeFromJar(5000, jar)).toBeNull();
  });

  it("has an icon for each category", () => {
    expect(categoryIcon("Medical")).toBe("🏥");
    expect(categoryIcon("Unknown")).toBe("💸");
  });
});
