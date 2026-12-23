import {
  addDays,
  buildModel,
  cycleStats,
  fertilityFor,
  findOverlap,
  formatRange,
  markDays,
  monthGrid,
  normalizePeriods,
  periodProblem,
  relativeDays,
  toIsoDate
} from "c/cycleTrackerUtils";

const d = (year, month, day) => ({ year, month, day });
const rec = (id, startDate, endDate) => ({ id, startDate, endDate });

// Three periods 28 and 30 days apart, each 5 days long.
const HISTORY = [
  rec("p1", "2026-09-01", "2026-09-05"),
  rec("p2", "2026-09-29", "2026-10-03"),
  rec("p3", "2026-10-29", "2026-11-02")
];

describe("dates", () => {
  it("adds days across months and years", () => {
    expect(addDays(d(2026, 12, 30), 3)).toEqual(d(2027, 1, 2));
    expect(addDays(d(2024, 3, 1), -1)).toEqual(d(2024, 2, 29));
  });

  it("formats ranges compactly", () => {
    expect(formatRange(d(2026, 5, 3), d(2026, 5, 7))).toBe("3 – 7 May");
    expect(formatRange(d(2026, 4, 29), d(2026, 5, 3))).toBe("29 Apr – 3 May");
    expect(formatRange(d(2026, 12, 30), d(2027, 1, 3))).toBe(
      "30 Dec 2026 – 3 Jan 2027"
    );
    expect(formatRange(d(2026, 5, 3), d(2026, 5, 3))).toBe("3 May");
  });

  it("says relative days in words", () => {
    expect(relativeDays(0)).toBe("Today");
    expect(relativeDays(1)).toBe("Tomorrow");
    expect(relativeDays(5)).toBe("In 5 days");
    expect(relativeDays(-2)).toBe("2 days ago");
  });

  it("builds a Sunday-first month grid of whole weeks", () => {
    const weeks = monthGrid(2026, 12);
    expect(weeks[0][0]).toMatchObject({ ...d(2026, 11, 29), inMonth: false });
    expect(weeks[0][2]).toMatchObject({ ...d(2026, 12, 1), inMonth: true });
    expect(weeks.every((w) => w.length === 7)).toBe(true);
    expect(weeks[weeks.length - 1][6]).toMatchObject(d(2027, 1, 2));
  });
});

describe("cycleStats", () => {
  it("uses defaults until something is measured", () => {
    const stats = cycleStats([]);
    expect(stats.avgCycle).toBe(28);
    expect(stats.avgPeriod).toBe(5);
    expect(stats.cycleIsEstimate).toBe(true);
    expect(stats.regular).toBeNull();
  });

  it("honours custom defaults within limits", () => {
    expect(cycleStats([], { cycleLength: 32, periodLength: 4 })).toMatchObject({
      avgCycle: 32,
      avgPeriod: 4
    });
    expect(cycleStats([], { cycleLength: 3 }).avgCycle).toBe(28);
  });

  it("averages gaps and lengths", () => {
    const stats = cycleStats(normalizePeriods(HISTORY));
    expect(stats.avgCycle).toBe(29);
    expect(stats.avgPeriod).toBe(5);
    expect(stats.minCycle).toBe(28);
    expect(stats.maxCycle).toBe(30);
    expect(stats.regular).toBe(true);
  });

  it("ignores a gap that means a period was not logged", () => {
    const stats = cycleStats(
      normalizePeriods([
        rec("a", "2026-01-01", "2026-01-05"),
        rec("b", "2026-01-29", "2026-02-02"),
        rec("c", "2026-05-01", "2026-05-05")
      ])
    );
    expect(stats.measuredCycles).toBe(1);
    expect(stats.avgCycle).toBe(28);
  });
});

describe("fertilityFor", () => {
  it("puts ovulation 14 days before the next period and the window around it", () => {
    expect(fertilityFor(d(2026, 11, 29))).toEqual({
      ovulation: d(2026, 11, 15),
      fertileStart: d(2026, 11, 10),
      fertileEnd: d(2026, 11, 16)
    });
  });
});

describe("buildModel", () => {
  it("is empty before anything is logged", () => {
    const model = buildModel([], d(2026, 12, 24));
    expect(model.current).toBeNull();
    expect(model.predicted).toEqual([]);
    expect(model.nextPeriod).toBeNull();
  });

  it("works out the current cycle, its phase and what comes next", () => {
    const today = d(2026, 11, 12);
    const model = buildModel(HISTORY, today);
    const c = model.current;
    expect(c.cycleDay).toBe(15);
    expect(c.expectedNext).toEqual(d(2026, 11, 27));
    expect(c.ovulation).toEqual(d(2026, 11, 13));
    expect(c.phase.key).toBe("fertile");
    expect(model.nextPeriod).toEqual(d(2026, 11, 27));
    expect(model.nextOvulation).toEqual(d(2026, 11, 13));
    expect(model.nextFertile).toEqual({
      start: d(2026, 11, 8),
      end: d(2026, 11, 14)
    });
    // Past cycles use the real next start.
    expect(model.periods[0].cycleLength).toBe(28);
    expect(model.periods[0].ovulation).toEqual(d(2026, 9, 15));
    expect(model.periods[0].fertilityPredicted).toBe(false);
  });

  it("knows the ovulation day and the period days", () => {
    expect(buildModel(HISTORY, d(2026, 11, 13)).current.phase.key).toBe(
      "ovulation"
    );
    const inPeriod = buildModel(HISTORY, d(2026, 10, 31)).current;
    expect(inPeriod.phase.key).toBe("period");
    expect(inPeriod.periodDay).toBe(3);
    expect(buildModel(HISTORY, d(2026, 11, 5)).current.phase.key).toBe(
      "follicular"
    );
    expect(buildModel(HISTORY, d(2026, 11, 20)).current.phase.key).toBe(
      "luteal"
    );
  });

  it("treats a period without an end as ongoing for the average length", () => {
    const model = buildModel(
      [...HISTORY.slice(0, 2), rec("p3", "2026-10-29", null)],
      d(2026, 10, 30)
    );
    expect(model.current.ongoing).toBe(true);
    expect(model.current.phase.key).toBe("period");
    expect(model.periods[2].shownEnd).toEqual(d(2026, 11, 2));
  });

  it("reports a late period and predicts from today", () => {
    const today = d(2026, 12, 1);
    const model = buildModel(HISTORY, today);
    expect(model.current.late).toBe(true);
    expect(model.current.daysLate).toBe(4);
    expect(model.current.phase.key).toBe("late");
    expect(model.predicted[0].start).toEqual(today);
    expect(model.nextPeriod).toEqual(today);
  });

  it("stops predicting when logging stopped long ago", () => {
    const model = buildModel(HISTORY, d(2027, 3, 1));
    expect(model.current.stale).toBe(true);
    expect(model.predicted).toEqual([]);
    expect(model.nextPeriod).toBeNull();
  });

  it("predicts future cycles up to the horizon", () => {
    const model = buildModel(HISTORY, d(2026, 11, 12), {
      horizon: d(2027, 2, 28)
    });
    expect(model.predicted.map((c) => toIsoDate(c.start))).toEqual([
      "2026-11-27",
      "2026-12-26",
      "2027-01-24",
      "2027-02-22"
    ]);
    expect(model.predicted[0].end).toEqual(d(2026, 12, 1));
  });
});

describe("markDays", () => {
  it("marks logged and predicted days with period over ovulation over fertile", () => {
    const today = d(2026, 11, 12);
    const model = buildModel(HISTORY, today);
    const marks = markDays(model, d(2026, 11, 1), d(2026, 12, 31), today);
    expect(marks.get("2026-11-02")).toEqual({
      kind: "period",
      predicted: false,
      periodId: "p3"
    });
    expect(marks.get("2026-11-13")).toMatchObject({
      kind: "ovulation",
      predicted: true
    });
    expect(marks.get("2026-11-10")).toMatchObject({ kind: "fertile" });
    expect(marks.get("2026-11-27")).toMatchObject({
      kind: "period",
      predicted: true
    });
    expect(marks.has("2026-11-20")).toBe(false);
    expect(marks.has("2026-10-31")).toBe(false);
  });
});

describe("validation", () => {
  const today = d(2026, 12, 24);

  it("needs a start that is not in the future", () => {
    expect(periodProblem({ start: null }, [], today)).toMatch(/started/);
    expect(periodProblem({ start: d(2026, 12, 25) }, [], today)).toMatch(
      /future/
    );
  });

  it("checks the end and the length", () => {
    expect(
      periodProblem({ start: d(2026, 12, 10), end: d(2026, 12, 9) }, [], today)
    ).toMatch(/before/);
    expect(
      periodProblem({ start: d(2026, 12, 1), end: d(2026, 12, 16) }, [], today)
    ).toMatch(/at most 15/);
    expect(
      periodProblem({ start: d(2026, 12, 1), end: d(2026, 12, 5) }, [], today)
    ).toBe("");
  });

  it("finds overlaps but not with itself", () => {
    expect(
      findOverlap({ id: "x", start: d(2026, 10, 2), end: d(2026, 10, 4) }, [
        ...HISTORY
      ])?.id
    ).toBe("p2");
    expect(
      findOverlap({ id: "p2", start: d(2026, 10, 2), end: d(2026, 10, 4) }, [
        ...HISTORY
      ])
    ).toBeNull();
    // An open period only blocks its start day.
    expect(
      findOverlap({ start: d(2026, 12, 3) }, [rec("o", "2026-12-01", null)])
    ).toBeNull();
    expect(
      periodProblem(
        { start: d(2026, 10, 1), end: d(2026, 10, 2) },
        HISTORY,
        today
      )
    ).toBe("This overlaps the period you logged for 29 Sep – 3 Oct.");
  });
});
