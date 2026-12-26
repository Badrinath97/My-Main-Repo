import {
  chartLayout,
  formatChange,
  formatDateTime,
  formatInr,
  lastDays,
  nearestPoint,
  niceTicks,
  parseNumber,
  priceTable,
  ratesFor,
  todayInIndia
} from "c/metalRateUtils";

const gold = (rateDate, ratePerGram) => ({
  metal: "Gold",
  rateDate,
  ratePerGram
});

describe("metalRateUtils", () => {
  it("prices each purity and weight", () => {
    const { rows } = priceTable("Gold", 12000);
    expect(rows.map((r) => [r.label, ...r.prices])).toEqual([
      ["24K", 12000, 96000, 120000],
      ["22K", 11000, 88000, 110000],
      ["18K", 9000, 72000, 90000]
    ]);
    expect(priceTable("Silver", 165).rows[0].prices[3]).toBe(165000);
    expect(priceTable("Platinum", 4117).rows[0].prices).toEqual([
      4117, 41170, 411700
    ]);
  });

  it("compares each day with the last one that has a rate", () => {
    const rates = ratesFor(
      [
        gold("2026-12-02", 100),
        { metal: "Silver", rateDate: "2026-12-02", ratePerGram: 1 },
        gold("2026-12-04", 110)
      ],
      "Gold"
    );
    expect(rates[0].change).toBeNull();
    expect(rates[1].change.amount).toBe(10);
    expect(rates[1].change.percent).toBeCloseTo(10);
    expect(rates[1].change.since).toBe("2026-12-02");
  });

  it("keeps the last days up to the newest rate", () => {
    const rates = ["2026-11-30", "2026-12-01", "2026-12-07"].map((d) =>
      gold(d, 1)
    );
    expect(lastDays(rates, 7).map((r) => r.rateDate)).toEqual([
      "2026-12-01",
      "2026-12-07"
    ]);
    expect(lastDays([], 7)).toEqual([]);
  });

  it("uses round axis values that cover the data, even a flat line", () => {
    expect(niceTicks(126, 133)).toEqual([126, 128, 130, 132, 134]);
    const flat = niceTicks(100, 100);
    expect(flat[0]).toBeLessThanOrEqual(100);
    expect(flat[flat.length - 1]).toBeGreaterThan(flat[0]);
  });

  it("lays the line out by date, so a missing day leaves space", () => {
    const { points, ticks } = chartLayout([
      gold("2026-12-01", 100),
      gold("2026-12-02", 104),
      gold("2026-12-05", 102)
    ]);
    expect(points.map((p) => p.x)).toEqual([0, 25, 100]);
    expect(points[1].y).toBeLessThan(points[2].y);
    points.forEach((p) => {
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(100);
    });
    expect(ticks[0].y).toBe(100);
    expect(nearestPoint(points, 60)).toBe(1);
    expect(nearestPoint(points, 70)).toBe(2);
    expect(chartLayout([gold("2026-12-01", 100)])).toBeNull();
  });

  it("formats rupees and changes", () => {
    expect(formatInr(127260)).toBe("₹1,27,260");
    expect(formatInr(164.5)).toBe("₹164.5");
    expect(formatInr(undefined)).toBe("—");
    expect(formatChange({ amount: -120, percent: -0.945 })).toBe(
      "▼ ₹120 (−0.94%)"
    );
    expect(formatChange({ amount: 0.3, percent: 0.002 })).toBe("No change");
    expect(formatChange(null)).toBe("—");
  });

  it("uses Indian time for dates", () => {
    expect(todayInIndia(new Date("2026-12-25T20:00:00Z"))).toBe("2026-12-26");
    expect(formatDateTime("2026-12-26T12:00:00.000Z")).toMatch(
      /26 Dec.*5:30\s?pm/i
    );
  });

  it("reads typed amounts", () => {
    expect(parseNumber("₹12,726")).toBe(12726);
    expect(parseNumber(" ")).toBeNull();
    expect(parseNumber("12k")).toBeNaN();
  });
});
