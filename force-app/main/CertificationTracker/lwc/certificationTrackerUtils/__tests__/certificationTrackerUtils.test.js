import {
  countBy,
  formatInr,
  formatUsd,
  initials,
  isValidDate,
  levelRank,
  parseIsoDate,
  platformColour,
  rateLabel,
  reduceErrors,
  rupeesPerDollar,
  summarise,
  timeAgo,
  toAmount,
  toIsoDate,
  isImageUrl,
  isReimbursed,
  outOfPocket,
  hexToRgb,
  toneStyle,
  isPlanned,
  timeUntil,
  costBadge,
  averageScore,
  examOutline,
  formatDuration,
  formatScore,
  hasExamScore
} from "c/certificationTrackerUtils";

const d = (year, month, day) => ({ year, month, day });
const TODAY = d(2026, 12, 21);

describe("dates", () => {
  it("parses and formats Apex dates", () => {
    expect(parseIsoDate("2025-03-14")).toEqual(d(2025, 3, 14));
    expect(parseIsoDate("2025-02-30")).toBeNull();
    expect(parseIsoDate("")).toBeNull();
    expect(toIsoDate(d(2025, 3, 4))).toBe("2025-03-04");
  });

  it("rejects days that do not exist", () => {
    expect(isValidDate(d(2024, 2, 29))).toBe(true);
    expect(isValidDate(d(2023, 2, 29))).toBe(false);
    expect(isValidDate(d(2025, 4, 31))).toBe(false);
  });

  it("says how long ago a certification was earned", () => {
    expect(timeAgo(TODAY, TODAY)).toBe("Today");
    expect(timeAgo(d(2026, 12, 20), TODAY)).toBe("Yesterday");
    expect(timeAgo(d(2026, 12, 1), TODAY)).toBe("20 days ago");
    expect(timeAgo(d(2026, 11, 22), TODAY)).toBe("29 days ago");
    expect(timeAgo(d(2026, 11, 21), TODAY)).toBe("1 month ago");
    expect(timeAgo(d(2026, 3, 14), TODAY)).toBe("9 months ago");
    expect(timeAgo(d(2025, 12, 21), TODAY)).toBe("1 year ago");
    expect(timeAgo(d(2025, 3, 14), TODAY)).toBe("1 year 9 months ago");
    expect(timeAgo(d(2020, 1, 31), d(2020, 2, 29))).toBe("1 month ago");
  });
});

describe("money", () => {
  it("formats dollars and rupees, with Indian grouping for rupees", () => {
    expect(formatUsd(200)).toBe("$200");
    expect(formatUsd(1234.5)).toBe("$1,234.50");
    expect(formatInr(17150)).toBe("₹17,150");
    expect(formatInr(117150.5)).toBe("₹1,17,150.50");
    expect(formatInr(null)).toBe("₹0");
  });

  it("works out the rupees paid per dollar", () => {
    expect(rupeesPerDollar(200, 17150)).toBeCloseTo(85.75);
    expect(rupeesPerDollar(0, 100)).toBeNull();
    expect(rupeesPerDollar("", 100)).toBeNull();
    expect(rateLabel(200, 17150)).toBe("₹85.75 per $1");
    expect(rateLabel(200, null)).toBe("");
  });

  it("treats blank input as no amount", () => {
    expect(toAmount("")).toBeNull();
    expect(toAmount(undefined)).toBeNull();
    expect(toAmount("abc")).toBeNull();
    expect(toAmount("12.5")).toBe(12.5);
  });
});

describe("summary", () => {
  const CERTS = [
    {
      platform: "Salesforce",
      costType: "Paid",
      costUsd: 200,
      costInr: 17150,
      earnedOn: "2026-03-14"
    },
    { platform: "Salesforce", costType: "Free", earnedOn: "2025-06-01" },
    {
      platform: "AWS",
      costType: "Paid",
      costUsd: 150,
      costInr: 12900.5,
      earnedOn: "2026-11-02"
    }
  ];

  it("adds up counts and spend", () => {
    expect(summarise(CERTS, TODAY)).toEqual({
      total: 3,
      free: 1,
      paid: 2,
      thisYear: 2,
      platforms: 2,
      reimbursed: 0,
      usd: 350,
      inr: 30050.5,
      reimbursedUsd: 0,
      reimbursedInr: 0,
      savedUsd: 0
    });
    expect(summarise([], TODAY).total).toBe(0);
  });

  it("counts a reimbursed certification as zero spend", () => {
    const withRefund = [
      ...CERTS,
      {
        platform: "Microsoft",
        costType: "Paid",
        costUsd: 165,
        costInr: 14200,
        reimbursed: true,
        earnedOn: "2026-05-05"
      }
    ];
    expect(summarise(withRefund, TODAY)).toMatchObject({
      total: 4,
      paid: 3,
      reimbursed: 1,
      usd: 350,
      inr: 30050.5,
      reimbursedUsd: 165,
      reimbursedInr: 14200
    });
  });

  it("counts per platform, most common first", () => {
    expect(countBy(CERTS, "platform")).toEqual([
      { value: "Salesforce", count: 2 },
      { value: "AWS", count: 1 }
    ]);
  });
});

describe("display helpers", () => {
  it("makes badge initials", () => {
    expect(initials("Salesforce")).toBe("SA");
    expect(initials("Google Cloud")).toBe("GC");
    expect(initials("Scrum.org")).toBe("SO");
  });

  it("keeps a colour per platform", () => {
    expect(platformColour("Salesforce")).toBe("#0176d3");
    expect(platformColour("Some Academy")).toBe(platformColour("Some Academy"));
  });

  it("ranks levels", () => {
    expect(levelRank("Foundational")).toBe(1);
    expect(levelRank("Intermediate")).toBe(3);
    expect(levelRank("Expert")).toBe(6);
    expect(levelRank("Unknown")).toBe(1);
  });

  it("reads Apex errors", () => {
    expect(reduceErrors({ body: { message: "Nope" } })).toBe("Nope");
    expect(reduceErrors(new Error("Boom"))).toBe("Boom");
  });
});

describe("reimbursement", () => {
  const paid = { costType: "Paid", costUsd: 200, costInr: 17150 };

  it("only a paid certification can be reimbursed", () => {
    expect(isReimbursed({ ...paid, reimbursed: true })).toBe(true);
    expect(isReimbursed(paid)).toBe(false);
    expect(isReimbursed({ costType: "Free", reimbursed: true })).toBe(false);
  });

  it("out of pocket is zero when reimbursed, the amounts otherwise", () => {
    expect(outOfPocket(paid)).toEqual({ usd: 200, inr: 17150 });
    expect(outOfPocket({ ...paid, reimbursed: true })).toEqual({
      usd: 0,
      inr: 0
    });
    expect(outOfPocket({ costType: "Free" })).toEqual({ usd: 0, inr: 0 });
  });
});

describe("isImageUrl", () => {
  it("accepts https links, including servlet links with a query string", () => {
    expect(
      isImageUrl(
        "https://drm.my.salesforce.com/servlet/servlet.ImageServer?id=015Rf00000MAGlB&oid=00DF0000000gZsu&lastMod=17467806380000"
      )
    ).toBe(true);
    expect(isImageUrl("  https://example.com/badge.png ")).toBe(true);
  });

  it("rejects blank, http, relative and spaced links", () => {
    expect(isImageUrl("")).toBe(false);
    expect(isImageUrl(null)).toBe(false);
    expect(isImageUrl("http://example.com/badge.png")).toBe(false);
    expect(isImageUrl("badge.png")).toBe(false);
    expect(isImageUrl("https://")).toBe(false);
    expect(isImageUrl("https://example.com/my badge.png")).toBe(false);
    expect(isImageUrl("https://example.com/" + "x".repeat(240))).toBe(false);
  });
});

describe("regular price of free certifications", () => {
  it("adds up what free certifications saved, ignoring paid ones", () => {
    const certs = [
      { costType: "Free", regularPriceUsd: 200 },
      { costType: "Free", regularPriceUsd: "99.5" },
      { costType: "Free" },
      { costType: "Paid", costUsd: 100, costInr: 8500, regularPriceUsd: 400 }
    ];
    expect(summarise(certs, TODAY).savedUsd).toBe(299.5);
  });
});

describe("platform tones for the dark theme", () => {
  it("turns hex colours into RGB", () => {
    expect(hexToRgb("#0176d3")).toEqual([1, 118, 211]);
    expect(hexToRgb("nonsense")).toEqual([161, 161, 170]);
  });

  it("gives every platform a tone, a glow colour and readable text", () => {
    expect(toneStyle("Salesforce")).toBe(
      "--tone:#0176d3;--tone-rgb:1, 118, 211;--tone-text:rgb(115, 180, 231)"
    );
    expect(toneStyle("Veltris Academy")).toMatch(
      /^--tone:#[0-9a-f]{6};--tone-rgb:\d+, \d+, \d+;--tone-text:rgb\(/
    );
  });
});

describe("To-do certifications", () => {
  it("says how far away the target date is", () => {
    const today = { year: 2026, month: 12, day: 29 };
    const at = (year, month, day) => timeUntil({ year, month, day }, today);
    expect(at(2026, 12, 29)).toBe("Today");
    expect(at(2026, 12, 30)).toBe("Tomorrow");
    expect(at(2027, 1, 3)).toBe("in 5 days");
    expect(at(2027, 1, 19)).toBe("in 3 weeks");
    expect(at(2027, 4, 30)).toBe("in 4 months");
    expect(at(2026, 12, 28)).toBe("1 day overdue");
    expect(at(2026, 12, 15)).toBe("2 weeks overdue");
  });

  it("are left out of the earned totals and spend", () => {
    const certs = [
      {
        costType: "Paid",
        costUsd: 100,
        costInr: 8500,
        earnedOn: "2026-01-05",
        platform: "Salesforce"
      },
      { costType: "Paid", costUsd: 400, planned: true, platform: "AWS" }
    ];
    expect(isPlanned(certs[1])).toBe(true);
    expect(isPlanned(certs[0])).toBe(false);
    const s = summarise(certs, TODAY);
    expect(s.total).toBe(1);
    expect(s.paid).toBe(1);
    expect(s.usd).toBe(100);
    expect(s.platforms).toBe(1);
    expect(outOfPocket(certs[1])).toEqual({ usd: 0, inr: 0 });
  });
});

describe("costBadge", () => {
  it("names the cost in one word", () => {
    expect(costBadge({ costType: "Free" }).label).toBe("Free");
    expect(costBadge({ costType: "Paid", costUsd: 200 })).toEqual({
      label: "Paid",
      className: "price price_paid"
    });
    expect(
      costBadge({ costType: "Paid", costUsd: 200, reimbursed: true }).label
    ).toBe("Reimbursed");
    expect(costBadge({ costType: "Free", reimbursed: true }).label).toBe(
      "Free"
    );
  });
});

describe("exam score", () => {
  it("finds the outline of a Salesforce exam from its name", () => {
    const pd2 = examOutline("Salesforce Certified Platform Developer II");
    expect(pd2.exam).toBe("Platform Developer II");
    expect(pd2.minutes).toBe(120);
    expect(pd2.sections).toHaveLength(5);
    expect(examOutline("Salesforce Certified Platform Developer").exam).toBe(
      "Platform Developer"
    );
    expect(examOutline("Platform Developer I").sections[0]).toBe(
      "Developer Fundamentals"
    );
    expect(
      examOutline("Salesforce Certified Platform Administrator").sections
    ).toHaveLength(7);
    expect(examOutline("Salesforce Certified Data 360 Consultant").exam).toBe(
      "Data 360 Consultant"
    );
    expect(
      examOutline("Salesforce Certified Agentforce Specialist").sections
    ).toContain("Prompt Engineering");
    expect(
      examOutline("Salesforce Certified Agentforce Service Consultant").sections
    ).toHaveLength(8);
    expect(examOutline("Salesforce Certified AI Associate")).toBeNull();
    expect(examOutline("Platform Developer", "AWS")).toBeNull();
    expect(hasExamScore("Salesforce")).toBe(true);
    expect(hasExamScore("AWS")).toBe(false);
  });

  it("averages the scores and formats them", () => {
    const sections = [
      { score: 75 },
      { score: 88 },
      { score: 87 },
      { score: 92 }
    ];
    expect(averageScore(sections)).toBe(85.5);
    expect(averageScore([])).toBeNull();
    expect(averageScore([{ score: "" }])).toBeNull();
    expect(formatScore(85.5)).toBe("85.5%");
    expect(formatScore(91)).toBe("91%");
    expect(formatScore(null)).toBe("");
  });

  it("writes a duration in minutes and seconds", () => {
    expect(formatDuration(1385)).toBe("23 min 5 s");
    expect(formatDuration(600)).toBe("10 min");
    expect(formatDuration(45)).toBe("45 s");
    expect(formatDuration(null)).toBe("");
  });
});
