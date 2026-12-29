import {
  countBy,
  formatNumber,
  isStale,
  percentOf,
  rankLadder,
  reduceErrors,
  sortByDate,
  toneStyle,
  typeLabel
} from "c/trailheadTrackerUtils";

describe("c-trailhead-tracker-utils", () => {
  it("labels known and new badge types", () => {
    expect(typeLabel("SUPERBADGE")).toBe("Superbadge");
    expect(typeLabel("STANDALONE")).toBe("Standalone");
    expect(typeLabel(undefined)).toBe("Other");
    expect(toneStyle("NEW")).toContain("161, 161, 170");
  });

  it("formats numbers and progress", () => {
    expect(formatNumber(74575)).toBe("74,575");
    expect(formatNumber(undefined)).toBe("0");
    expect(percentOf(74575, 100000)).toBe(74);
    expect(percentOf(300, 200)).toBe(100);
    expect(percentOf(5, 0)).toBe(0);
  });

  it("marks the ranks up to the current one as reached", () => {
    const ladder = rankLadder("Ranger");
    expect(ladder).toHaveLength(12);
    expect(ladder.filter((r) => r.isReached)).toHaveLength(7);
    expect(ladder.filter((r) => r.isCurrent).map((r) => r.name)).toEqual([
      "Ranger"
    ]);
    expect(ladder[7]).toMatchObject({ badges: 200, points: 100000 });
    expect(ladder[7].imageUrl).toMatch(/\/double-star-ranger\.png$/);
    expect(rankLadder("New rank").some((r) => r.isReached)).toBe(false);
  });

  it("counts items per value, most first, then by name", () => {
    expect(
      countBy([{ t: "B" }, { t: "A" }, { t: "MODULE" }, { t: "MODULE" }], "t")
    ).toEqual([
      { value: "MODULE", count: 2 },
      { value: "A", count: 1 },
      { value: "B", count: 1 }
    ]);
  });

  it("sorts by date with missing dates last", () => {
    const items = [{}, { d: "2025-01-01" }, { d: "2026-01-01" }];
    const dates = (newestFirst) =>
      sortByDate(items, "d", newestFirst).map((i) => i.d);
    expect(dates(true)).toEqual(["2026-01-01", "2025-01-01", undefined]);
    expect(dates(false)).toEqual(["2025-01-01", "2026-01-01", undefined]);
  });

  it("knows when saved data is old", () => {
    const now = Date.parse("2026-12-29T10:00:00Z");
    expect(isStale("2026-12-29T09:55:00Z", 10, now)).toBe(false);
    expect(isStale("2026-12-29T09:50:00Z", 10, now)).toBe(true);
    expect(isStale(undefined, 10, now)).toBe(true);
  });

  it("reads messages from errors", () => {
    expect(reduceErrors({ body: { message: "No" } })).toBe("No");
    expect(reduceErrors({ body: [{ message: "A" }, { message: "B" }] })).toBe(
      "A, B"
    );
    expect(reduceErrors(new Error("Oops"))).toBe("Oops");
  });
});
