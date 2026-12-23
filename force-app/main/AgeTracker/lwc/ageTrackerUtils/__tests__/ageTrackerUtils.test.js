import {
  ageGap,
  birthdayProgress,
  calculateAge,
  formatShortDate,
  initialsOf,
  relationGroup,
  countdownLabel,
  daysInMonth,
  formatDate,
  formatNumber,
  isValidDate,
  msUntilMidnight,
  nextBirthday,
  ordinal,
  parseIsoDate,
  reduceErrors,
  toIsoDate,
  weekdayOf
} from "c/ageTrackerUtils";

const d = (year, month, day) => ({ year, month, day });

describe("calculateAge", () => {
  it("counts completed years, months and remaining days", () => {
    expect(calculateAge(d(1990, 5, 17), d(2026, 12, 21))).toMatchObject({
      years: 36,
      months: 7,
      days: 4
    });
  });

  it("is exactly N years on the birthday and one day less the day before", () => {
    expect(calculateAge(d(1990, 5, 17), d(2026, 5, 17))).toMatchObject({
      years: 36,
      months: 0,
      days: 0
    });
    expect(calculateAge(d(1990, 5, 17), d(2026, 5, 16))).toMatchObject({
      years: 35,
      months: 11,
      days: 29
    });
  });

  it("changes by exactly one day as each day passes", () => {
    const birth = d(2000, 1, 31);
    expect(calculateAge(birth, d(2026, 2, 27))).toMatchObject({
      months: 0,
      days: 27
    });
    // 28 Feb is the end of the month, so the month born on the 31st completes.
    expect(calculateAge(birth, d(2026, 2, 28))).toMatchObject({
      months: 1,
      days: 0
    });
    expect(calculateAge(birth, d(2026, 3, 1))).toMatchObject({
      months: 1,
      days: 1
    });
    expect(calculateAge(birth, d(2026, 3, 30))).toMatchObject({
      months: 1,
      days: 30
    });
    expect(calculateAge(birth, d(2026, 3, 31))).toMatchObject({
      months: 2,
      days: 0
    });
  });

  it("handles 29 February birthdays", () => {
    const leap = d(2000, 2, 29);
    expect(calculateAge(leap, d(2001, 2, 27))).toMatchObject({
      years: 0,
      months: 11,
      days: 29
    });
    expect(calculateAge(leap, d(2001, 2, 28))).toMatchObject({
      years: 1,
      months: 0,
      days: 0
    });
    expect(calculateAge(leap, d(2001, 3, 1))).toMatchObject({
      years: 1,
      months: 0,
      days: 1
    });
    expect(calculateAge(leap, d(2004, 2, 29))).toMatchObject({
      years: 4,
      months: 0,
      days: 0
    });
  });

  it("is zero on the day of birth and counts total days", () => {
    expect(calculateAge(d(2026, 12, 21), d(2026, 12, 21))).toEqual({
      years: 0,
      months: 0,
      days: 0,
      totalMonths: 0,
      totalDays: 0
    });
    expect(calculateAge(d(2025, 12, 21), d(2026, 12, 21)).totalDays).toBe(365);
    expect(calculateAge(d(2023, 12, 21), d(2024, 12, 21)).totalDays).toBe(366);
  });

  it("returns null for future or invalid dates", () => {
    expect(calculateAge(d(2027, 1, 1), d(2026, 12, 21))).toBeNull();
    expect(calculateAge(d(2023, 2, 29), d(2026, 12, 21))).toBeNull();
  });
});

describe("nextBirthday", () => {
  it("counts down to this year's birthday when still ahead", () => {
    expect(nextBirthday(d(1990, 12, 25), d(2026, 12, 21))).toEqual({
      date: d(2026, 12, 25),
      daysUntil: 4,
      turning: 36,
      isToday: false
    });
  });

  it("moves to next year once the birthday has passed", () => {
    expect(nextBirthday(d(1990, 5, 17), d(2026, 12, 21))).toMatchObject({
      date: d(2027, 5, 17),
      daysUntil: 147,
      turning: 37
    });
  });

  it("flags a birthday today", () => {
    expect(nextBirthday(d(1990, 12, 21), d(2026, 12, 21))).toMatchObject({
      daysUntil: 0,
      turning: 36,
      isToday: true
    });
  });

  it("celebrates 29 February on 28 February in non-leap years", () => {
    expect(nextBirthday(d(2000, 2, 29), d(2027, 1, 1)).date).toEqual(
      d(2027, 2, 28)
    );
    expect(nextBirthday(d(2000, 2, 29), d(2028, 1, 1)).date).toEqual(
      d(2028, 2, 29)
    );
  });
});

describe("date helpers", () => {
  it("parses and formats ISO dates", () => {
    expect(parseIsoDate("1990-05-17")).toEqual(d(1990, 5, 17));
    expect(parseIsoDate("2023-02-29")).toBeNull();
    expect(parseIsoDate(null)).toBeNull();
    expect(toIsoDate(d(990, 5, 7))).toBe("0990-05-07");
  });

  it("validates real calendar days", () => {
    expect(isValidDate(d(2024, 2, 29))).toBe(true);
    expect(isValidDate(d(2026, 4, 31))).toBe(false);
    expect(isValidDate(d(2026, 13, 1))).toBe(false);
    expect(isValidDate({})).toBe(false);
    expect(daysInMonth(2026, 2)).toBe(28);
  });

  it("formats labels", () => {
    expect(formatDate(d(1990, 5, 17))).toBe("17 May 1990");
    expect(weekdayOf(d(2026, 12, 21))).toBe("Monday");
    expect(formatNumber(13367)).toBe("13,367");
    expect(countdownLabel(0)).toBe("Today!");
    expect(countdownLabel(1)).toBe("Tomorrow");
    expect(countdownLabel(9)).toBe("in 9 days");
    expect([1, 2, 3, 4, 11, 12, 13, 21, 22, 101].map(ordinal)).toEqual([
      "1st",
      "2nd",
      "3rd",
      "4th",
      "11th",
      "12th",
      "13th",
      "21st",
      "22nd",
      "101st"
    ]);
  });

  it("times the next local midnight", () => {
    const now = new Date(2026, 11, 21, 23, 59, 0);
    expect(msUntilMidnight(now)).toBe(61000);
  });

  it("reduces Apex errors to a message", () => {
    expect(reduceErrors({ body: { message: "Boom" } })).toBe("Boom");
    expect(reduceErrors(new Error("Plain"))).toBe("Plain");
  });
});

describe("card helpers", () => {
  it("makes initials from letters only", () => {
    expect(initialsOf("Myself (Original)")).toBe("MO");
    expect(initialsOf("Alekhya Akka")).toBe("AA");
    expect(initialsOf("nana")).toBe("N");
    expect(initialsOf("  ")).toBe("?");
  });

  it("groups relations for colour", () => {
    expect(relationGroup("Self")).toBe("self");
    expect(relationGroup("Mother-in-law")).toBe("inlaw");
    expect(relationGroup("Brother")).toBe("sibling");
    expect(relationGroup("Friend")).toBe("friend");
    expect(relationGroup("Godparent")).toBe("other");
  });

  it("measures progress towards the next birthday", () => {
    expect(birthdayProgress(d(1990, 12, 22), d(2026, 12, 22))).toBe(100);
    expect(birthdayProgress(d(1990, 12, 23), d(2026, 12, 22))).toBe(
      100 - Math.round(100 / 365)
    );
    expect(birthdayProgress(d(1990, 6, 22), d(2026, 12, 22))).toBe(50);
  });

  it("does not call the day of birth a birthday", () => {
    const born = d(2026, 12, 22);
    expect(nextBirthday(born, born)).toMatchObject({
      turning: 1,
      daysUntil: 365,
      isToday: false
    });
    expect(birthdayProgress(born, born)).toBe(0);
  });

  it("formats short dates", () => {
    expect(formatShortDate(d(2027, 4, 10))).toBe("Sat, 10 Apr");
  });
});

describe("ageGap", () => {
  it("finds the older person and the exact gap", () => {
    expect(ageGap(d(1965, 12, 21), d(1990, 5, 17))).toEqual({
      older: "a",
      years: 24,
      months: 4,
      days: 26,
      totalMonths: 292,
      totalDays: 8913
    });
    expect(ageGap(d(1990, 5, 17), d(1965, 12, 21)).older).toBe("b");
  });

  it("matches the age difference shown on the cards", () => {
    // Born a month and a day apart.
    expect(ageGap(d(1997, 10, 11), d(1997, 11, 12))).toMatchObject({
      years: 0,
      months: 1,
      days: 1,
      totalDays: 32
    });
  });

  it("treats the same birthday as no gap", () => {
    expect(ageGap(d(1997, 11, 20), d(1997, 11, 20))).toMatchObject({
      older: null,
      totalDays: 0
    });
  });

  it("rejects invalid dates", () => {
    expect(ageGap(d(2023, 2, 29), d(1990, 1, 1))).toBeNull();
  });
});
