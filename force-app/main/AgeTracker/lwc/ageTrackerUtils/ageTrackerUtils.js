/**
 * Age maths for the Age Tracker. Pure functions, no LWC imports, so they are
 * unit tested in isolation (see __tests__).
 *
 * Dates are handled as { year, month (1-12), day } parts and compared through
 * Date.UTC, never through local Date objects: a birth date is a calendar day,
 * not an instant, so time zones and daylight-saving shifts must not move it.
 */

const MS_PER_DAY = 86400000;

export const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December"
];

const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
];

/** Days in a month (month 1-12), leap years included. */
export function daysInMonth(year, month) {
  // Day 0 of the next month is the last day of this one.
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** "1990-05-17" (as Apex serialises a Date) -> { year, month, day }, or null. */
export function parseIsoDate(iso) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || "");
  if (!match) {
    return null;
  }
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3])
  };
  return isValidDate(parts) ? parts : null;
}

/** True when the parts name a real calendar day (e.g. not 31 April or 29 Feb 2023). */
export function isValidDate({ year, month, day } = {}) {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  );
}

/** { year, month, day } -> "YYYY-MM-DD" (the format Apex expects for a Date). */
export function toIsoDate({ year, month, day }) {
  const pad = (n, width) => String(n).padStart(width, "0");
  return `${pad(year, 4)}-${pad(month, 2)}-${pad(day, 2)}`;
}

/** Today in the browser's time zone - the user's own "today". */
export function todayParts(now = new Date()) {
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  };
}

function toUtc({ year, month, day }) {
  return Date.UTC(year, month - 1, day);
}

/** Whole days from a to b (negative when b is earlier). */
export function daysBetween(a, b) {
  return Math.round((toUtc(b) - toUtc(a)) / MS_PER_DAY);
}

/** -1 / 0 / 1 like a comparator. */
export function compareDates(a, b) {
  return Math.sign(toUtc(a) - toUtc(b));
}

/**
 * The date `months` calendar months after `start`, with the day clamped to
 * the end of a shorter month (31 Jan + 1 month = 28/29 Feb).
 */
function addMonths(start, months) {
  const index = start.month - 1 + months;
  const year = start.year + Math.floor(index / 12);
  const month = (((index % 12) + 12) % 12) + 1;
  return { year, month, day: Math.min(start.day, daysInMonth(year, month)) };
}

/**
 * Exact age on `today` as completed years, months and remaining days.
 *
 * A month counts as completed on the same day-of-month as the birth day,
 * or on the last day of a month that is too short to have it. So someone
 * born on 31 January completes a month on 28 February, and a 29 February
 * baby turns a year older on 28 February in non-leap years. The remaining
 * days are counted from that last "month-iversary", so they are never
 * negative and never exceed the length of a month.
 *
 * Returns null when the birth date is invalid or after today.
 */
export function calculateAge(birth, today) {
  if (!isValidDate(birth) || !isValidDate(today)) {
    return null;
  }
  if (compareDates(birth, today) > 0) {
    return null;
  }
  let totalMonths =
    (today.year - birth.year) * 12 + (today.month - birth.month);
  const birthDayThisMonth = Math.min(
    birth.day,
    daysInMonth(today.year, today.month)
  );
  if (today.day < birthDayThisMonth) {
    totalMonths -= 1;
  }
  const lastMonthiversary = addMonths(birth, totalMonths);
  return {
    years: Math.floor(totalMonths / 12),
    months: totalMonths % 12,
    days: daysBetween(lastMonthiversary, today),
    totalMonths,
    totalDays: daysBetween(birth, today)
  };
}

/**
 * The next birthday on or after `today`: its date, days to go, the age that
 * will be reached, and whether it is today. A 29 February birthday is
 * celebrated on 28 February in non-leap years (consistent with calculateAge).
 */
export function nextBirthday(birth, today) {
  if (!isValidDate(birth) || !isValidDate(today)) {
    return null;
  }
  const onYear = (year) => ({
    year,
    month: birth.month,
    day: Math.min(birth.day, daysInMonth(year, birth.month))
  });
  let date = onYear(today.year);
  // Already passed this year, or born today (a first birthday is next year).
  if (compareDates(date, today) < 0 || date.year === birth.year) {
    date = onYear(today.year + 1);
  }
  const daysUntil = daysBetween(today, date);
  return {
    date,
    daysUntil,
    turning: date.year - birth.year,
    isToday: daysUntil === 0
  };
}

/** Milliseconds until the next local midnight (plus a small margin). */
export function msUntilMidnight(now = new Date()) {
  const midnight = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    1
  );
  return Math.max(1000, midnight.getTime() - now.getTime());
}

/** "17 May 1990" */
export function formatDate({ year, month, day }) {
  return `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** "Thursday" */
export function weekdayOf(parts) {
  return WEEKDAYS[new Date(toUtc(parts)).getUTCDay()];
}

/** "1 year" / "3 years" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** 12345 -> "12,345" without depending on the user's locale. */
export function formatNumber(value) {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
}

/** "Today!" / "Tomorrow" / "in 12 days" */
export function countdownLabel(daysUntil) {
  if (daysUntil === 0) {
    return "Today!";
  }
  if (daysUntil === 1) {
    return "Tomorrow";
  }
  return `in ${daysUntil} days`;
}

/** 1 -> "1st", 22 -> "22nd", 13 -> "13th" */
export function ordinal(n) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) {
    return `${n}th`;
  }
  return n + ({ 1: "st", 2: "nd", 3: "rd" }[n % 10] || "th");
}

/**
 * How far through the year towards the next birthday, 0-100. Measured from
 * the last birthday (or the birth itself, for a baby under one year).
 */
export function birthdayProgress(birth, today) {
  const next = nextBirthday(birth, today);
  if (!next) {
    return 0;
  }
  if (next.isToday) {
    return 100;
  }
  const lastYear = next.date.year - 1;
  let previous = {
    year: lastYear,
    month: birth.month,
    day: Math.min(birth.day, daysInMonth(lastYear, birth.month))
  };
  if (compareDates(previous, birth) < 0) {
    previous = birth;
  }
  const span = daysBetween(previous, next.date);
  return span > 0 ? Math.round((daysBetween(previous, today) / span) * 100) : 0;
}

/**
 * Up to two initials from the letters and digits of a name, so
 * "Myself (Original)" gives "MO" rather than "M(".
 */
export function initialsOf(name) {
  const words = String(name || "")
    .split(/\s+/)
    .map((w) => w.replace(/[^\p{L}\p{N}]/gu, ""))
    .filter(Boolean);
  if (!words.length) {
    return "?";
  }
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// Relation -> colour group. Any relation not listed (including values added
// to the picklist later) falls into "other", so nothing breaks.
const RELATION_GROUPS = {
  Self: "self",
  Spouse: "partner",
  Father: "elder",
  Mother: "elder",
  Grandfather: "elder",
  Grandmother: "elder",
  Uncle: "elder",
  Aunt: "elder",
  Son: "child",
  Daughter: "child",
  Grandson: "child",
  Granddaughter: "child",
  Nephew: "child",
  Niece: "child",
  Brother: "sibling",
  Sister: "sibling",
  Cousin: "sibling",
  Friend: "friend",
  Colleague: "friend"
};

/** 'self' | 'partner' | 'elder' | 'child' | 'sibling' | 'inlaw' | 'friend' | 'other' */
export function relationGroup(relationship) {
  if (/-in-law$/i.test(relationship || "")) {
    return "inlaw";
  }
  return RELATION_GROUPS[relationship] || "other";
}

/** "Fri, 10 Apr" - a short date for the upcoming-birthday strip. */
export function formatShortDate(parts) {
  return `${weekdayOf(parts).slice(0, 3)}, ${parts.day} ${MONTHS[parts.month - 1].slice(0, 3)}`;
}

/**
 * The exact age gap between two people: who is older and by how many
 * years, months and days. Uses the same month rules as calculateAge (the
 * gap is the older person's age on the day the younger one was born), so it
 * matches what the cards show.
 *
 * Returns { older: 'a' | 'b' | null, years, months, days, totalMonths,
 * totalDays } - older is null when both were born on the same day - or null
 * if either date is invalid.
 */
export function ageGap(birthA, birthB) {
  if (!isValidDate(birthA) || !isValidDate(birthB)) {
    return null;
  }
  const order = compareDates(birthA, birthB);
  if (order === 0) {
    return {
      older: null,
      years: 0,
      months: 0,
      days: 0,
      totalMonths: 0,
      totalDays: 0
    };
  }
  const [first, second] = order < 0 ? [birthA, birthB] : [birthB, birthA];
  return { older: order < 0 ? "a" : "b", ...calculateAge(first, second) };
}

/** Readable message from an Apex / LDS error or a plain Error. */
export function reduceErrors(error) {
  const errors = Array.isArray(error) ? error : [error];
  return errors
    .filter(Boolean)
    .map((e) => {
      if (Array.isArray(e.body)) {
        return e.body.map((b) => b.message).join(", ");
      }
      return e.body?.message || e.message || String(e);
    })
    .join(", ");
}
