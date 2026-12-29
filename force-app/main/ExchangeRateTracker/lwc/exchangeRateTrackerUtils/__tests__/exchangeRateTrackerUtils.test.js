import {
  chartLayout,
  direction,
  formatChange,
  formatDate,
  formatDateTime,
  formatInr,
  formatMonth,
  lastDays,
  nearestPoint,
  niceTicks,
  parseNumber,
  reduceErrors,
  withChanges
} from "c/exchangeRateTrackerUtils";

const rates = [
  { rateDate: "2026-12-24", rate: 92.89 },
  { rateDate: "2026-12-28", rate: 93.5 },
  { rateDate: "2026-12-29", rate: 93.58 }
];

describe("rates", () => {
  it("adds the change since the rate before, across weekends", () => {
    const result = withChanges(rates);
    expect(result[0].change).toBeNull();
    expect(result[1].change.since).toBe("2026-12-24");
    expect(result[2].change.amount).toBeCloseTo(0.08);
    expect(result[2].change.percent).toBeCloseTo(0.0856, 3);
  });

  it("keeps the days up to the newest rate", () => {
    expect(lastDays(rates, 1)).toEqual(rates.slice(1));
    expect(lastDays(rates, 7)).toEqual(rates);
    expect(lastDays([], 7)).toEqual([]);
  });
});

describe("chart", () => {
  it("picks round axis values around the data", () => {
    expect(niceTicks(92, 93.58)).toEqual([92, 92.5, 93, 93.5, 94]);
    expect(niceTicks(93, 93).length).toBeGreaterThan(1);
  });

  it("spaces points by date and keeps them inside the plot", () => {
    const { points, path } = chartLayout(rates);
    expect(points.map((p) => p.x)).toEqual([0, 80, 100]);
    points.forEach((p) => {
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(100);
    });
    expect(path).toMatch(/^M0\.00 .* L80\.00 .* L100\.00 /);
    expect(chartLayout(rates.slice(0, 1))).toBeNull();
  });

  it("finds the closest point", () => {
    expect(nearestPoint(chartLayout(rates).points, 85)).toBe(1);
  });
});

describe("formatting", () => {
  it("formats rupees the Indian way, with paise", () => {
    expect(formatInr(93.5)).toBe("₹93.50");
    expect(formatInr(935800)).toBe("₹9,35,800.00");
  });

  it("formats rises, falls and no change", () => {
    expect(formatChange({ amount: 0.08, percent: 0.0856 })).toBe(
      "▲ ₹0.08 (+0.09%)"
    );
    expect(formatChange({ amount: -0.5, percent: -0.534 })).toBe(
      "▼ ₹0.50 (−0.53%)"
    );
    expect(formatChange({ amount: 0, percent: 0 })).toBe("No change");
    expect(direction(null)).toBe(0);
  });

  it("formats dates, and times in India", () => {
    expect(formatDate("2026-12-29")).toBe("29 Dec 2026");
    expect(formatDate("2026-12-29", false)).toBe("29 Dec");
    expect(formatMonth("1995-01-01")).toBe("Jan 1995");
    expect(formatDateTime("2026-12-29T18:45:00.000Z")).toMatch(/30 Dec, 12:15/);
  });

  it("reads typed amounts", () => {
    expect(parseNumber("$1,000.50")).toBe(1000.5);
    expect(parseNumber(" ₹5 ")).toBe(5);
    expect(parseNumber("")).toBeNull();
    expect(parseNumber("abc")).toBeNaN();
    expect(parseNumber("-5")).toBeNaN();
  });

  it("reads messages from any error", () => {
    expect(reduceErrors({ body: { message: "Apex" } })).toBe("Apex");
    expect(reduceErrors({ body: [{ message: "a" }, { message: "b" }] })).toBe(
      "a, b"
    );
    expect(reduceErrors(new Error("JS"))).toBe("JS");
  });
});
