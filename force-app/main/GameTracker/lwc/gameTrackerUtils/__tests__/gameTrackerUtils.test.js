import {
  countByPlatform,
  discountLabel,
  formatInr,
  isImageUrl,
  parseMoney,
  reduceErrors,
  summarise,
  toneStyle
} from "c/gameTrackerUtils";

describe("c-game-tracker-utils", () => {
  it("reads typed amounts, telling blank from invalid", () => {
    expect(parseMoney("₹1,999.50")).toBe(1999.5);
    expect(parseMoney("0")).toBe(0);
    expect(parseMoney("  ")).toBeNull();
    expect(parseMoney("abc")).toBeNaN();
    expect(parseMoney("1.2.3")).toBeNaN();
  });

  it("formats rupees with Indian grouping", () => {
    expect(formatInr(117150)).toBe("₹1,17,150");
    expect(formatInr(99.5)).toBe("₹99.50");
  });

  it("accepts only https image links", () => {
    expect(isImageUrl(" https://cdn.example.com/a.jpg?w=300 ")).toBe(true);
    expect(isImageUrl("http://cdn.example.com/a.jpg")).toBe(false);
    expect(isImageUrl("https://cdn.example.com/a b.jpg")).toBe(false);
    expect(isImageUrl(undefined)).toBe(false);
  });

  it("works out the discount only when both prices are known", () => {
    expect(discountLabel(500, 2000)).toBe("75% off");
    expect(discountLabel(0, 2000)).toBe("100% off");
    expect(discountLabel(2000, 2000)).toBe("");
    expect(discountLabel(undefined, 2000)).toBe("");
    expect(discountLabel(500, undefined)).toBe("");
  });

  it("totals only free games that have the price", () => {
    expect(
      summarise([
        { claimedFree: true, actualCost: 2000, lowestSalePrice: 400 },
        { claimedFree: true, actualCost: 1000 },
        { claimedFree: true },
        { claimedFree: false, actualCost: 5000, lowestSalePrice: 900 }
      ])
    ).toEqual({
      total: 4,
      free: 3,
      saved: 3000,
      savedCount: 2,
      lowest: 400,
      lowestCount: 1
    });
  });

  it("counts platforms, most first", () => {
    const games = ["GOG Games", "Epic Games", "Epic Games"].map((platform) => ({
      platform
    }));
    expect(countByPlatform(games)).toEqual([
      { value: "Epic Games", count: 2 },
      { value: "GOG Games", count: 1 }
    ]);
  });

  it("gives an unknown platform a neutral colour", () => {
    expect(toneStyle("Steam")).toContain("--tone:#a1a1aa");
  });

  it("reads Apex errors", () => {
    expect(reduceErrors({ body: { message: "Nope" } })).toBe("Nope");
  });
});
