/**
 * Cycle maths for the Cycle Tracker. Pure functions, no LWC imports, so they
 * are unit tested in isolation (see __tests__).
 *
 * Dates are { year, month (1-12), day } parts compared through Date.UTC, never
 * local Date objects: a period day is a calendar day, not an instant, so time
 * zones and daylight-saving shifts must not move it.
 *
 * The predictions use the usual calendar method:
 *   - cycle length   average gap between period start dates (last 6 cycles;
 *                    gaps under 15 or over 60 days are treated as a missed
 *                    log and left out), 28 days until one is measured
 *   - period length  average logged length (last 6), 5 days until one is logged
 *   - ovulation      14 days before the next period starts (luteal phase)
 *   - fertile window the 5 days before ovulation, ovulation day and the day after
 * They are estimates for awareness, not medical advice or contraception.
 */

const MS_PER_DAY = 86400000;

export const DEFAULT_CYCLE_DAYS = 28;
export const DEFAULT_PERIOD_DAYS = 5;
/** Days from ovulation to the next period. */
export const LUTEAL_DAYS = 14;
export const FERTILE_DAYS_BEFORE = 5;
export const FERTILE_DAYS_AFTER = 1;
/** Longest period the form accepts (mirrors CycleService.MAX_PERIOD_DAYS). */
export const MAX_PERIOD_DAYS = 15;
/** Gaps outside this range are not real cycles (a period was not logged). */
export const MIN_CYCLE_DAYS = 15;
export const MAX_CYCLE_DAYS = 60;
/** How many recent cycles the averages use. */
export const RECENT_CYCLES = 6;
/** Cycles differing by no more than this many days count as regular. */
export const REGULAR_SPREAD_DAYS = 7;

/** Flow choices (mirror the Flow__c picklist). */
export const FLOWS = [
  { value: "Spotting", label: "Spotting", icon: "·" },
  { value: "Light", label: "Light", icon: "💧" },
  { value: "Medium", label: "Medium", icon: "💧💧" },
  { value: "Heavy", label: "Heavy", icon: "💧💧💧" }
];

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

export const WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday"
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

/** True when a <= day <= b. */
export function isBetween(day, a, b) {
  return compareDates(day, a) >= 0 && compareDates(day, b) <= 0;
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

/** 0 = Sunday ... 6 = Saturday */
export function weekdayIndex(parts) {
  return new Date(toUtc(parts)).getUTCDay();
}

// ------------------------------------------------------------- formatting

/** "17 May 2026" */
export function formatDate({ year, month, day }) {
  return `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** "Sun, 17 May" */
export function formatShortDate(parts) {
  return `${WEEKDAYS[weekdayIndex(parts)].slice(0, 3)}, ${parts.day} ${MONTHS[
    parts.month - 1
  ].slice(0, 3)}`;
}

/** "17 May" */
export function formatDayMonth(parts) {
  return `${parts.day} ${MONTHS[parts.month - 1].slice(0, 3)}`;
}

/** "Thursday, 17 May 2026" */
export function formatLongDate(parts) {
  return `${WEEKDAYS[weekdayIndex(parts)]}, ${formatDate(parts)}`;
}

/** "3 – 7 May", "29 Apr – 3 May", "30 Dec 2026 – 3 Jan 2027" */
export function formatRange(a, b) {
  if (!b || compareDates(a, b) === 0) {
    return formatDayMonth(a);
  }
  if (a.year !== b.year) {
    return `${formatDate(a)} – ${formatDate(b)}`;
  }
  if (a.month === b.month) {
    return `${a.day} – ${formatDayMonth(b)}`;
  }
  return `${formatDayMonth(a)} – ${formatDayMonth(b)}`;
}

/** "1 day" / "3 days" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** 0 -> "Today", 1 -> "Tomorrow", 5 -> "In 5 days", -2 -> "2 days ago" */
export function relativeDays(days) {
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Tomorrow";
  }
  if (days === -1) {
    return "Yesterday";
  }
  return days > 0 ? `In ${days} days` : `${-days} days ago`;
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

// ------------------------------------------------------------- the model

/**
 * CycleData records -> periods with parsed dates, oldest first. Records
 * without a usable start date are dropped.
 */
export function normalizePeriods(records) {
  return (records || [])
    .map((r) => ({
      ...r,
      start: parseIsoDate(r.startDate),
      end: parseIsoDate(r.endDate)
    }))
    .filter((p) => p.start)
    .sort((a, b) => compareDates(a.start, b.start) || cmp(a.id, b.id));
}

function cmp(a, b) {
  return String(a || "").localeCompare(String(b || ""));
}

function mean(list) {
  return list.reduce((sum, n) => sum + n, 0) / list.length;
}

/** Days in a period, both ends included. */
export function periodLength(start, end) {
  return daysBetween(start, end) + 1;
}

/**
 * Average cycle and period length from the logged periods (oldest first).
 * Falls back to the given defaults until something is measured.
 */
export function cycleStats(periods, defaults = {}) {
  const fallbackCycle = clampInt(
    defaults.cycleLength,
    MIN_CYCLE_DAYS + 6,
    MAX_CYCLE_DAYS,
    DEFAULT_CYCLE_DAYS
  );
  const fallbackPeriod = clampInt(
    defaults.periodLength,
    1,
    MAX_PERIOD_DAYS,
    DEFAULT_PERIOD_DAYS
  );
  const gaps = [];
  for (let i = 1; i < periods.length; i++) {
    const gap = daysBetween(periods[i - 1].start, periods[i].start);
    if (gap >= MIN_CYCLE_DAYS && gap <= MAX_CYCLE_DAYS) {
      gaps.push(gap);
    }
  }
  const recentGaps = gaps.slice(-RECENT_CYCLES);
  const lengths = periods
    .filter((p) => p.end && compareDates(p.end, p.start) >= 0)
    .map((p) => periodLength(p.start, p.end))
    .slice(-RECENT_CYCLES);
  const minCycle = recentGaps.length ? Math.min(...recentGaps) : null;
  const maxCycle = recentGaps.length ? Math.max(...recentGaps) : null;
  return {
    avgCycle: recentGaps.length ? Math.round(mean(recentGaps)) : fallbackCycle,
    avgPeriod: lengths.length ? Math.round(mean(lengths)) : fallbackPeriod,
    minCycle,
    maxCycle,
    measuredCycles: recentGaps.length,
    measuredPeriods: lengths.length,
    cycleIsEstimate: recentGaps.length === 0,
    periodIsEstimate: lengths.length === 0,
    regular:
      recentGaps.length >= 2 ? maxCycle - minCycle <= REGULAR_SPREAD_DAYS : null
  };
}

function clampInt(value, min, max, fallback) {
  const n = Number(value);
  return Number.isInteger(n) && n >= min && n <= max ? n : fallback;
}

/** Ovulation and fertile window of the cycle that ends the day before nextStart. */
export function fertilityFor(nextStart) {
  const ovulation = addDays(nextStart, -LUTEAL_DAYS);
  return {
    ovulation,
    fertileStart: addDays(ovulation, -FERTILE_DAYS_BEFORE),
    fertileEnd: addDays(ovulation, FERTILE_DAYS_AFTER)
  };
}

/**
 * Everything the tracker shows, worked out for `today`.
 *
 * periods    logged periods, oldest first, each with:
 *              shownEnd       logged end, or start + average length - 1
 *              endKnown       whether the end was logged
 *              lengthDays     days from start to shownEnd
 *              cycleLength    days to the next logged start (null for the last)
 *              ovulation, fertileStart, fertileEnd
 *              fertilityPredicted  true when based on a predicted next start
 * stats      see cycleStats
 * current    the cycle today falls in (null before the first log):
 *              period, cycleDay, inPeriod, periodDay, ongoing,
 *              expectedNext, daysUntilNext, late, daysLate, stale,
 *              ovulation, fertileStart, fertileEnd, phase
 * predicted  future cycles from the next expected start up to `horizon`:
 *              start, end, ovulation, fertileStart, fertileEnd
 * nextPeriod / nextOvulation / nextFertile
 *            the next of each on or after today (or the one in progress)
 */
export function buildModel(records, today, options = {}) {
  const periods = normalizePeriods(records);
  const stats = cycleStats(periods, options);
  const horizon = options.horizon || addDays(today, 400);
  const { avgCycle, avgPeriod } = stats;

  const enriched = periods.map((p, i) => {
    const next = periods[i + 1];
    const endKnown = Boolean(p.end) && compareDates(p.end, p.start) >= 0;
    const shownEnd = endKnown ? p.end : addDays(p.start, avgPeriod - 1);
    const nextStart = next ? next.start : addDays(p.start, avgCycle);
    return {
      ...p,
      endKnown,
      shownEnd,
      lengthDays: periodLength(p.start, shownEnd),
      cycleLength: next ? daysBetween(p.start, next.start) : null,
      ...fertilityFor(nextStart),
      fertilityPredicted: !next
    };
  });

  // The cycle today belongs to: the last period that has started.
  const started = enriched.filter((p) => compareDates(p.start, today) <= 0);
  const period = started[started.length - 1] || null;
  let current = null;
  const predicted = [];

  if (period) {
    const cycleDay = daysBetween(period.start, today) + 1;
    const expectedNext = addDays(period.start, avgCycle);
    const inPeriod = isBetween(today, period.start, period.shownEnd);
    const daysUntilNext = daysBetween(today, expectedNext);
    // A cycle running far past the longest real cycle means logging stopped.
    const stale = cycleDay > MAX_CYCLE_DAYS;
    const late = !stale && !inPeriod && daysUntilNext < 0;
    current = {
      period,
      cycleDay,
      cycleLength: Math.max(avgCycle, cycleDay),
      inPeriod,
      periodDay: inPeriod ? cycleDay : null,
      ongoing: inPeriod && !period.endKnown,
      expectedNext,
      daysUntilNext,
      late,
      daysLate: late ? -daysUntilNext : 0,
      stale,
      ovulation: period.ovulation,
      fertileStart: period.fertileStart,
      fertileEnd: period.fertileEnd
    };
    current.phase = phaseOf(current, today);

    // Future cycles. When late, the next period is expected any day, so the
    // predictions start from today; a stale history predicts nothing.
    if (!stale) {
      const lastLogged = enriched[enriched.length - 1];
      let start = addDays(lastLogged.start, avgCycle);
      if (compareDates(start, today) < 0) {
        start = today;
      }
      while (compareDates(start, horizon) <= 0 && predicted.length < 60) {
        const nextStart = addDays(start, avgCycle);
        predicted.push({
          start,
          end: addDays(start, avgPeriod - 1),
          ...fertilityFor(nextStart)
        });
        start = nextStart;
      }
    }
  }

  return {
    periods: enriched,
    stats,
    current,
    predicted,
    ...upcoming(current, predicted, today)
  };
}

/** Where today sits in the cycle: { key, label, hint }. */
export function phaseOf(current, today) {
  if (current.stale) {
    return {
      key: "stale",
      label: "No recent period logged",
      hint: "Log your latest period to see predictions again."
    };
  }
  if (current.inPeriod) {
    return {
      key: "period",
      label: `Period · day ${current.periodDay}`,
      hint: current.ongoing
        ? "Mark it ended when it finishes to sharpen predictions."
        : "Rest, hydrate and be kind to yourself."
    };
  }
  if (current.late) {
    return {
      key: "late",
      label: `Period ${plural(current.daysLate, "day")} late`,
      hint: "Cycles vary - stress, travel and illness can delay a period."
    };
  }
  if (compareDates(today, current.ovulation) === 0) {
    return {
      key: "ovulation",
      label: "Ovulation day",
      hint: "Estimated peak fertility today."
    };
  }
  if (isBetween(today, current.fertileStart, current.fertileEnd)) {
    return {
      key: "fertile",
      label: "Fertile window",
      hint: "Higher chance of pregnancy on these days."
    };
  }
  if (compareDates(today, current.fertileStart) < 0) {
    return {
      key: "follicular",
      label: "Follicular phase",
      hint: "Energy often rises as the body prepares to ovulate."
    };
  }
  return {
    key: "luteal",
    label: "Luteal phase",
    hint:
      current.daysUntilNext <= 3
        ? "PMS symptoms are common in the days before a period."
        : "After ovulation, before the next period."
  };
}

/** The next period, ovulation and fertile window on or after today. */
function upcoming(current, predicted, today) {
  if (!current || current.stale) {
    return { nextPeriod: null, nextOvulation: null, nextFertile: null };
  }
  const nextPeriod = predicted[0] ? predicted[0].start : current.expectedNext;
  const cycles = [
    {
      ovulation: current.ovulation,
      fertileStart: current.fertileStart,
      fertileEnd: current.fertileEnd
    },
    ...predicted
  ];
  const ov = cycles.find((c) => compareDates(c.ovulation, today) >= 0);
  const fw = cycles.find((c) => compareDates(c.fertileEnd, today) >= 0);
  return {
    nextPeriod,
    nextOvulation: ov ? ov.ovulation : null,
    nextFertile: fw ? { start: fw.fertileStart, end: fw.fertileEnd } : null
  };
}

// ---------------------------------------------------------------- marks

const PRIORITY = { period: 3, ovulation: 2, fertile: 1 };

/**
 * What each day between `from` and `to` is, as a Map of "YYYY-MM-DD" ->
 * { kind: 'period' | 'ovulation' | 'fertile', predicted, periodId }.
 * A period beats ovulation beats the fertile window; a logged day beats a
 * predicted one. Days with nothing to show are not in the map.
 */
export function markDays(model, from, to, today) {
  const marks = new Map();
  const put = (day, kind, predicted, periodId) => {
    if (!isBetween(day, from, to)) {
      return;
    }
    const key = toIsoDate(day);
    const had = marks.get(key);
    if (had) {
      const better =
        PRIORITY[kind] > PRIORITY[had.kind] ||
        (PRIORITY[kind] === PRIORITY[had.kind] && had.predicted && !predicted);
      if (!better) {
        return;
      }
    }
    marks.set(key, { kind, predicted, periodId });
  };
  const span = (a, b, fn) => {
    // Skip the parts outside the range without walking them.
    let day = compareDates(a, from) < 0 ? from : a;
    const last = compareDates(b, to) > 0 ? to : b;
    while (compareDates(day, last) <= 0) {
      fn(day);
      day = addDays(day, 1);
    }
  };

  for (const p of model.periods) {
    span(p.start, p.shownEnd, (day) =>
      // An unlogged end is a guess only for the days still to come.
      put(day, "period", !p.endKnown && compareDates(day, today) > 0, p.id)
    );
    span(p.fertileStart, p.fertileEnd, (day) =>
      put(day, "fertile", p.fertilityPredicted)
    );
    put(p.ovulation, "ovulation", p.fertilityPredicted);
  }
  for (const c of model.predicted) {
    span(c.start, c.end, (day) => put(day, "period", true));
    span(c.fertileStart, c.fertileEnd, (day) => put(day, "fertile", true));
    put(c.ovulation, "ovulation", true);
  }
  return marks;
}

/**
 * The weeks of a month for a calendar (Sunday first), each day with its
 * parts and whether it belongs to the month.
 */
export function monthGrid(year, month) {
  const first = { year, month, day: 1 };
  const start = addDays(first, -weekdayIndex(first));
  const last = { year, month, day: daysInMonth(year, month) };
  const end = addDays(last, 6 - weekdayIndex(last));
  const weeks = [];
  let day = start;
  while (compareDates(day, end) <= 0) {
    const week = [];
    for (let i = 0; i < 7; i++) {
      week.push({ ...day, inMonth: day.month === month });
      day = addDays(day, 1);
    }
    weeks.push(week);
  }
  return weeks;
}

// ----------------------------------------------------------- validation

/**
 * The first reason a period cannot be saved, or "" when it can. Mirrors the
 * checks in CycleService.
 *   draft   { id, start, end } (parts; end may be null for "still on it")
 *   others  the other logged periods (CycleData)
 */
export function periodProblem(draft, others, today) {
  const { start, end } = draft;
  if (!start) {
    return "Enter the day your period started.";
  }
  if (compareDates(start, today) > 0) {
    return "The start date cannot be in the future.";
  }
  if (end) {
    if (compareDates(end, start) < 0) {
      return "The end date cannot be before the start date.";
    }
    if (periodLength(start, end) > MAX_PERIOD_DAYS) {
      return `A period can be at most ${MAX_PERIOD_DAYS} days. Check the dates.`;
    }
  }
  const clash = findOverlap(draft, others);
  if (clash) {
    return `This overlaps the period you logged for ${formatRange(
      clash.start,
      clash.end
    )}.`;
  }
  return "";
}

/**
 * The first other period sharing a day with the draft, or null. A period
 * without an end date counts as its start day only (same rule as Apex).
 */
export function findOverlap(draft, others) {
  const end = draft.end || draft.start;
  for (const o of others || []) {
    if (o.id && o.id === draft.id) {
      continue;
    }
    const oStart = parseIsoDate(o.startDate);
    if (!oStart) {
      continue;
    }
    const oEnd = parseIsoDate(o.endDate) || oStart;
    if (
      compareDates(oStart, end) <= 0 &&
      compareDates(oEnd, draft.start) >= 0
    ) {
      return { ...o, start: oStart, end: oEnd };
    }
  }
  return null;
}
