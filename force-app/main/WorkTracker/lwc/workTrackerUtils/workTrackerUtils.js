/**
 * Career maths for the Work Tracker. Pure functions, no LWC imports, so they
 * are unit tested in isolation (see __tests__).
 *
 * Dates are { year, month (1-12), day } parts compared through Date.UTC, never
 * local Date objects: a joining date is a calendar day, not an instant.
 *
 *   - time at a company   joining day to relieving day, both included (today
 *                         while you still work there)
 *   - total experience    the time at every company; gaps between jobs do not
 *                         count and days shared by two companies count once
 *   - hike                revised CTC against the CTC just before it, both as
 *                         an amount and as a percentage of the old CTC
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

// ------------------------------------------------------------------ dates

/** Days in a month (month 1-12), leap years included. */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** True when the parts name a real calendar day. */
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

/** "2026-05-17" (as Apex serialises a Date) -> { year, month, day }, or null. */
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

/** { year, month, day } -> "YYYY-MM-DD". */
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

function fromUtc(ms) {
  const d = new Date(ms);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate()
  };
}

/** Whole days from a to b (negative when b is earlier). */
export function daysBetween(a, b) {
  return Math.round((toUtc(b) - toUtc(a)) / MS_PER_DAY);
}

/** -1 / 0 / 1 like a comparator. */
export function compareDates(a, b) {
  return Math.sign(toUtc(a) - toUtc(b));
}

export function addDays(parts, days) {
  return fromUtc(toUtc(parts) + days * MS_PER_DAY);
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

/** Adds calendar months; 31 Jan + 1 month is the last day of February. */
export function addMonths({ year, month, day }, count) {
  const index = year * 12 + (month - 1) + count;
  const y = Math.floor(index / 12);
  const m = (index % 12) + 1;
  return { year: y, month: m, day: Math.min(day, daysInMonth(y, m)) };
}

// -------------------------------------------------------------- durations

/**
 * Time from a to b, both days included, as { years, months, days }:
 * 1 Jan 2020 to 31 Dec 2020 is exactly one year.
 */
export function durationBetween(a, b) {
  const end = addDays(b, 1);
  if (compareDates(end, a) <= 0) {
    return { years: 0, months: 0, days: 0 };
  }
  let months = (end.year - a.year) * 12 + (end.month - a.month);
  if (compareDates(addMonths(a, months), end) > 0) {
    months--;
  }
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: daysBetween(addMonths(a, months), end)
  };
}

/** Adds durations up; 30 leftover days count as a month. */
export function sumDurations(list) {
  const days = list.reduce((sum, d) => sum + d.days, 0);
  const months =
    list.reduce((sum, d) => sum + d.years * 12 + d.months, 0) +
    Math.floor(days / 30);
  return {
    years: Math.floor(months / 12),
    months: months % 12,
    days: days % 30
  };
}

/**
 * Total experience over companies with { start, end }: back-to-back and
 * overlapping jobs are joined into one stretch first, so nothing is counted
 * twice.
 */
export function totalExperience(companies) {
  const spans = companies
    .filter((c) => compareDates(c.end, c.start) >= 0)
    .map((c) => ({ start: c.start, end: c.end }))
    .sort((a, b) => compareDates(a.start, b.start));
  const merged = [];
  for (const span of spans) {
    const last = merged[merged.length - 1];
    if (last && compareDates(span.start, addDays(last.end, 1)) <= 0) {
      if (compareDates(span.end, last.end) > 0) {
        last.end = span.end;
      }
    } else {
      merged.push(span);
    }
  }
  return sumDurations(merged.map((s) => durationBetween(s.start, s.end)));
}

// ------------------------------------------------------------- formatting

/** "17 May 2026" */
export function formatDate({ year, month, day }) {
  return `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** "1 day" / "3 days" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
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

/** { years: 2, months: 5, days: 3 } -> "2 yrs 5 mos 3 days"; zero parts are left out. */
export function formatDuration({ years, months, days }) {
  const parts = [];
  if (years) {
    parts.push(plural(years, "yr"));
  }
  if (months) {
    parts.push(plural(months, "mo"));
  }
  if (days || !parts.length) {
    parts.push(plural(days, "day"));
  }
  return parts.join(" ");
}

/** 1250000 -> "₹12,50,000"; "—" when not known. */
export function formatInr(value) {
  if (value === null || value === undefined || !Number.isFinite(value)) {
    return "—";
  }
  return `₹${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0
  }).format(value)}`;
}

/** 1250000 -> "12.5 LPA"; "" when not known. */
export function formatLpa(value) {
  if (!value) {
    return "";
  }
  return `${Number((value / 100000).toFixed(2))} LPA`;
}

/** 150000 -> "+₹1,50,000", -5000 -> "−₹5,000" */
export function formatChange(value) {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${value < 0 ? "−" : "+"}${formatInr(Math.abs(value))}`;
}

/** 12.5 -> "+12.5%", -4 -> "−4%"; at most two decimals. */
export function formatPercent(value) {
  if (value === null || value === undefined) {
    return "—";
  }
  return `${value < 0 ? "−" : "+"}${roundTo2(Math.abs(value))}%`;
}

export function roundTo2(value) {
  return Number(value.toFixed(2));
}

/**
 * Typed text -> a number, ignoring ₹, commas and spaces ("₹12,50,000").
 * null when blank, NaN when it is not a number.
 */
export function parseNumber(text) {
  const clean = String(text ?? "").replace(/[₹,\s]/g, "");
  if (!clean) {
    return null;
  }
  return /^-?\d*\.?\d+$|^-?\d+\.$/.test(clean) ? Number(clean) : NaN;
}

// ------------------------------------------------------------- the model

/** The percentage change from one amount to another, or null. */
export function percentChange(from, to) {
  return from > 0 && to > 0 ? ((to - from) / from) * 100 : null;
}

const known = (value) => (value > 0 ? Number(value) : null);

/** { amount, percent } from the old value to the new; nulls if unknown or same. */
function change(from, to) {
  if (!from || !to || from === to) {
    return { amount: null, percent: null };
  }
  return { amount: to - from, percent: percentChange(from, to) };
}

/**
 * Designation and salary at a company just before `date` (every revision when
 * no date is given), leaving out the revision being edited.
 */
export function stateBefore(experience, date, excludeId) {
  const state = {
    designation: experience.designation,
    ctc: known(experience.annualCtc),
    takeHome: known(experience.monthlyTakeHome)
  };
  for (const r of sortedRevisions(experience)) {
    if (
      (excludeId && r.id === excludeId) ||
      (date && compareDates(r.date, date) >= 0)
    ) {
      continue;
    }
    state.designation = r.designation || state.designation;
    state.ctc = known(r.annualCtc) || state.ctc;
    state.takeHome = known(r.monthlyTakeHome) || state.takeHome;
  }
  return state;
}

function sortedRevisions(experience) {
  return (experience.revisions || [])
    .map((r) => ({ ...r, date: parseIsoDate(r.effectiveDate) }))
    .filter((r) => r.date)
    .sort((a, b) => compareDates(a.date, b.date));
}

const sameText = (a, b) =>
  (a || "").trim().toLowerCase() === (b || "").trim().toLowerCase();

/**
 * Everything the tracker shows, worked out for `today` from the
 * WorkExperienceData records.
 *
 * companies  latest joined first, each with:
 *              start, end       end is the relieving date, or today
 *              leaving          the relieving date (may still be ahead), or null
 *              isCurrent, duration
 *              designation, ctc, takeHome   the latest ones there
 *              joined           what you joined with, against the salary at the
 *                               previous company (joined.hike)
 *              events           the revisions, oldest first: prevCtc, ctc,
 *                               hike, takeHome, takeHomeHike, promoted, ...
 * total      total experience { years, months, days }
 * latest     the company you work for now (else the last one), or null
 * lastHike / averageHike / promotions / growth
 */
export function buildModel(records, today) {
  const sorted = (records || [])
    .map((r) => ({ ...r, start: parseIsoDate(r.joiningDate) }))
    .filter((r) => r.start)
    .sort((a, b) => compareDates(a.start, b.start));

  let previousCtc = null;
  const companies = sorted.map((r, index) => {
    const leaving = parseIsoDate(r.relievingDate);
    const isCurrent = !leaving || compareDates(leaving, today) >= 0;
    const end = isCurrent ? today : leaving;
    const joinedCtc = known(r.annualCtc);
    const state = {
      designation: r.designation,
      ctc: joinedCtc,
      takeHome: known(r.monthlyTakeHome)
    };
    const joined = {
      ...state,
      prevCtc: previousCtc,
      hike: change(previousCtc, joinedCtc)
    };
    const events = sortedRevisions(r).map((rev) => {
      const before = { ...state };
      state.designation = rev.designation || state.designation;
      state.ctc = known(rev.annualCtc) || state.ctc;
      state.takeHome = known(rev.monthlyTakeHome) || state.takeHome;
      return {
        id: rev.id,
        date: rev.date,
        notes: rev.notes,
        designation: state.designation,
        prevDesignation: before.designation,
        promoted: !sameText(before.designation, state.designation),
        prevCtc: before.ctc,
        ctc: state.ctc,
        hike: change(before.ctc, state.ctc),
        takeHome: state.takeHome,
        takeHomeHike: change(before.takeHome, state.takeHome)
      };
    });
    previousCtc = state.ctc || previousCtc;
    return {
      ...r,
      ...state,
      index,
      joinedDesignation: r.designation,
      end,
      leaving,
      isCurrent,
      duration: durationBetween(r.start, end),
      joined,
      events
    };
  });

  const events = companies.flatMap((c) =>
    c.events.map((e) => ({ ...e, company: c.company }))
  );
  const hikes = events
    .filter((e) => e.hike.percent !== null)
    .sort((a, b) => compareDates(a.date, b.date));
  const newestFirst = [...companies].reverse();
  const latest = newestFirst.find((c) => c.isCurrent) || newestFirst[0] || null;
  const firstCtc = companies
    .flatMap((c) => [c.joined.ctc, ...c.events.map((e) => e.ctc)])
    .find(Boolean);
  return {
    companies: newestFirst,
    total: totalExperience(companies),
    latest,
    lastHike: hikes[hikes.length - 1] || null,
    hikeCount: hikes.length,
    averageHike: hikes.length
      ? hikes.reduce((sum, e) => sum + e.hike.percent, 0) / hikes.length
      : null,
    promotions: events.filter((e) => e.promoted).length,
    firstCtc: firstCtc || null,
    growth: change(firstCtc, latest?.ctc)
  };
}

/**
 * The career as strip segments from the first joining day to today, oldest
 * first: { company (null for a gap), start, end, days }. Where companies
 * overlap, the later one starts when the earlier one ends.
 */
export function careerSegments(companies) {
  const segments = [];
  let next = null;
  for (const c of [...companies].reverse()) {
    if (next && compareDates(c.start, next) > 0) {
      const end = addDays(c.start, -1);
      segments.push({
        company: null,
        start: next,
        end,
        days: daysBetween(next, end) + 1
      });
    }
    const start = next && compareDates(next, c.start) > 0 ? next : c.start;
    const days = daysBetween(start, c.end) + 1;
    if (days > 0) {
      segments.push({ company: c, start, end: c.end, days });
      next = addDays(c.end, 1);
    }
  }
  return segments;
}

// ----------------------------------------------------------- validation
// The first reason a draft cannot be saved, or "" when it can. These mirror
// the checks in WorkService.

const OUTSIDE_EMPLOYMENT =
  "The effective date must be after you joined and not after you left.";

/** NaN fails too, so text that is not a number is caught here. */
function badSalary(...amounts) {
  return amounts.some((a) => a !== null && !(a > 0));
}

function isDuring(day, joining, relieving) {
  return (
    compareDates(day, joining) > 0 &&
    (!relieving || compareDates(day, relieving) <= 0)
  );
}

/** draft: { company, designation, start, end, ctc, takeHome } */
export function experienceProblem(draft, revisions, today) {
  if (!draft.company?.trim()) {
    return "Enter the company name.";
  }
  if (!draft.designation?.trim()) {
    return "Enter the designation you joined with.";
  }
  if (!draft.start) {
    return "Enter your joining date.";
  }
  if (compareDates(draft.start, today) > 0) {
    return "The joining date cannot be in the future.";
  }
  if (draft.end && compareDates(draft.end, draft.start) < 0) {
    return "The relieving date cannot be before the joining date.";
  }
  if (badSalary(draft.ctc, draft.takeHome)) {
    return "Salary amounts must be more than zero.";
  }
  const outside = sortedRevisions({ revisions }).some(
    (r) => !isDuring(r.date, draft.start, draft.end)
  );
  return outside
    ? "An appraisal at this company falls outside these dates. Change or delete it first."
    : "";
}

/** draft: { id, date, designation, ctc, takeHome } */
export function revisionProblem(draft, experience, today) {
  if (!draft.date) {
    return "Enter the date it took effect.";
  }
  if (compareDates(draft.date, today) > 0) {
    return "The effective date cannot be in the future.";
  }
  if (
    !isDuring(
      draft.date,
      parseIsoDate(experience.joiningDate),
      parseIsoDate(experience.relievingDate)
    )
  ) {
    return OUTSIDE_EMPLOYMENT;
  }
  if (
    !draft.designation?.trim() &&
    draft.ctc === null &&
    draft.takeHome === null
  ) {
    return "Enter a new designation or a revised salary.";
  }
  if (badSalary(draft.ctc, draft.takeHome)) {
    return "Salary amounts must be more than zero.";
  }
  const clash = sortedRevisions(experience).some(
    (r) => r.id !== draft.id && compareDates(r.date, draft.date) === 0
  );
  return clash
    ? "You already have an appraisal on this date. Edit that one instead."
    : "";
}
