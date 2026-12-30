/**
 * Leave maths for the Leave Tracker. Pure functions, no LWC imports, so they
 * are unit tested in isolation (see __tests__).
 *
 * Dates are { year, month (1-12), day } parts compared through a day serial
 * (Date.UTC / ms per day), never local Date objects: a leave day is a
 * calendar day, not an instant, so time zones must not move it.
 *
 * THE POLICIES live in POLICIES below. LeaveService.cls checks the same
 * dates and leave types on save: change both together.
 *
 *   Quarterly (Jan 2023 - Mar 2026), leave year Jan - Dec
 *     12 Planned + 6 Sick a year, credited at the start of each quarter:
 *     3 Planned + 1.5 Sick on 1 Jan, 1 Apr, 1 Jul and 1 Oct.
 *     Jan - Mar 2026 is a short last year: only its 1 Jan credit.
 *
 *   Half-yearly (from Apr 2026), leave year Apr - Mar
 *     10 General + 15 Privilege + 1 My Day a year (26), credited at the
 *     start of each half: 5 General + 7.5 Privilege on 1 Apr and 1 Oct,
 *     and the single My Day on 1 Apr.
 *
 * Carry forward: under the half-yearly policy, unused General and
 * Privilege days move into the next leave year (from FY 2026-27 on, no
 * limit); unused My Day lapses. Under the quarterly policy nothing carried
 * over: what was left each December lapsed, and FY 2026-27 starts fresh.
 */

const MS_PER_DAY = 86400000;

export const MONTHS_SHORT = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec"
];

const WEEKDAYS_SHORT = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

/** Every leave type: Leave_Type__c value -> how it is shown. */
export const LEAVE_TYPES = {
  Planned: { label: "Planned Leave", short: "PL", tone: "planned", icon: "🏖️" },
  Sick: { label: "Sick Leave", short: "SL", tone: "sick", icon: "🤒" },
  General: { label: "General Leave", short: "GL", tone: "general", icon: "🌿" },
  Privilege: {
    label: "Privilege Leave",
    short: "PrL",
    tone: "privilege",
    icon: "✨"
  },
  "My Day": { label: "My Day", short: "MD", tone: "myday", icon: "🎈" }
};

/**
 * Office rules for using leaves, shown by the Leave rules button. Kept as
 * data beside POLICIES so a rule changes in one place.
 */
export const LEAVE_RULES = {
  /** Shortest leave allowed at a time, by type (in days). */
  minimumDays: { Privilege: 2 },
  noticePeriodDays: 60,
  /** The only types that can be used while serving notice. */
  noticePeriodTypes: ["General"],
  /** Types that can be cashed out. */
  encashable: ["Privilege"],
  /** Types whose unused balance moves to the next leave year (half-yearly policy). */
  carryForward: ["General", "Privilege"]
};

/**
 * The leave policies, oldest first. `credits` are relative to the start of
 * each leave year: `month` months after it, these amounts are added.
 * A policy's last year is cut short at `to`; credits after that are dropped.
 * `carryForward` lists the types whose unused days move into the policy's
 * next leave year; every other type lapses at the end of the year.
 */
export const POLICIES = [
  {
    id: "quarterly",
    name: "Quarterly policy",
    from: { year: 2023, month: 1, day: 1 },
    to: { year: 2026, month: 3, day: 31 },
    yearStartMonth: 1,
    cadence: "Credited every quarter",
    periodPrefix: "Q",
    types: ["Planned", "Sick"],
    carryForward: [],
    credits: [
      { month: 0, amounts: { Planned: 3, Sick: 1.5 } },
      { month: 3, amounts: { Planned: 3, Sick: 1.5 } },
      { month: 6, amounts: { Planned: 3, Sick: 1.5 } },
      { month: 9, amounts: { Planned: 3, Sick: 1.5 } }
    ]
  },
  {
    id: "half-yearly",
    name: "Half-yearly policy",
    from: { year: 2026, month: 4, day: 1 },
    to: null,
    yearStartMonth: 4,
    cadence: "Credited every 6 months",
    periodPrefix: "H",
    types: ["General", "Privilege", "My Day"],
    carryForward: LEAVE_RULES.carryForward,
    credits: [
      { month: 0, amounts: { General: 5, Privilege: 7.5, "My Day": 1 } },
      { month: 6, amounts: { General: 5, Privilege: 7.5 } }
    ]
  }
];

// ------------------------------------------------------------------ dates

/** "2026-04-01" (as Apex serialises a Date) -> { year, month, day }, or null. */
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

export function isValidDate({ year, month, day } = {}) {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 1 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= new Date(Date.UTC(year, month, 0)).getUTCDate()
  );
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

/** Milliseconds until the next local midnight (at least one second). */
export function msUntilMidnight(now = new Date()) {
  const next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
  return Math.max(1000, next.getTime() - now.getTime());
}

/** Whole days since 1970-01-01 for a calendar day. */
export function serial({ year, month, day }) {
  return Math.round(Date.UTC(year, month - 1, day) / MS_PER_DAY);
}

export function fromSerial(n) {
  const d = new Date(n * MS_PER_DAY);
  return {
    year: d.getUTCFullYear(),
    month: d.getUTCMonth() + 1,
    day: d.getUTCDate()
  };
}

/** Negative, zero or positive, like a sort comparator. */
export function compareDates(a, b) {
  return serial(a) - serial(b);
}

/** The first day of the month `months` after the given year/month. */
function addMonths({ year, month }, months) {
  const index = year * 12 + (month - 1) + months;
  return { year: Math.floor(index / 12), month: (index % 12) + 1, day: 1 };
}

function lastDayBefore(date) {
  return fromSerial(serial(date) - 1);
}

/** 0 = Sunday ... 6 = Saturday. */
export function weekdayIndex(date) {
  return new Date(Date.UTC(date.year, date.month - 1, date.day)).getUTCDay();
}

/** Calendar days from start to end, both included (0 if end is before start). */
export function calendarDays(start, end) {
  return Math.max(0, serial(end) - serial(start) + 1);
}

/** Monday to Friday between start and end, both included. */
export function workingDays(start, end) {
  let count = 0;
  for (let n = serial(start); n <= serial(end); n++) {
    const weekday = (n + 4) % 7; // 1970-01-01 was a Thursday
    if (weekday !== 0 && weekday !== 6) {
      count++;
    }
  }
  return count;
}

/** "5 Jan 2026". */
export function formatDate(date) {
  return `${date.day} ${MONTHS_SHORT[date.month - 1]} ${date.year}`;
}

/** "Mon, 5 Jan". */
export function formatDayShort(date) {
  return `${WEEKDAYS_SHORT[weekdayIndex(date)]}, ${date.day} ${
    MONTHS_SHORT[date.month - 1]
  }`;
}

/** "Mon". */
export function weekdayShort(date) {
  return WEEKDAYS_SHORT[weekdayIndex(date)];
}

/** "Jan 2026". */
export function formatMonth(date) {
  return `${MONTHS_SHORT[date.month - 1]} ${date.year}`;
}

/** 3 -> "3", 1.5 -> "1.5", -0.5 -> "-0.5"; never "1.50" or "3.0". */
export function formatNumber(n) {
  const rounded = Math.round((Number(n) || 0) * 100) / 100;
  return String(Object.is(rounded, -0) ? 0 : rounded);
}

/** 1 -> "1 day", 0.5 -> "0.5 day", 2.5 -> "2.5 days". */
export function formatDays(n) {
  return `${formatNumber(n)} ${Math.abs(n) <= 1 ? "day" : "days"}`;
}

// --------------------------------------------------------------- policies

/** The policy in force on a date, or null before the first one. */
export function policyFor(date) {
  return (
    POLICIES.find(
      (p) =>
        compareDates(date, p.from) >= 0 &&
        (!p.to || compareDates(date, p.to) <= 0)
    ) || null
  );
}

/** Leave types allowed on a date (empty before the first policy). */
export function typesOn(date) {
  return policyFor(date)?.types || [];
}

/**
 * The leave year containing a date:
 *   { key, policy, start, end, label, rangeLabel, credits: [{ date, amounts, label, periodEnd }] }
 * or null when no policy covers the date.
 */
export function cycleFor(date) {
  const policy = policyFor(date);
  if (!policy) {
    return null;
  }
  const startYear =
    date.month >= policy.yearStartMonth ? date.year : date.year - 1;
  return buildCycle(policy, startYear);
}

function buildCycle(policy, startYear) {
  let start = { year: startYear, month: policy.yearStartMonth, day: 1 };
  if (compareDates(start, policy.from) < 0) {
    start = policy.from;
  }
  let end = lastDayBefore(
    addMonths({ year: startYear, month: policy.yearStartMonth }, 12)
  );
  const shortened = policy.to && compareDates(end, policy.to) > 0;
  if (shortened) {
    end = policy.to;
  }
  const yearStart = { year: startYear, month: policy.yearStartMonth };
  const credits = policy.credits
    .map((c, i) => {
      const date = addMonths(yearStart, c.month);
      const next = policy.credits[i + 1];
      const periodEnd = next
        ? lastDayBefore(addMonths(yearStart, next.month))
        : lastDayBefore(addMonths(yearStart, 12));
      return {
        date,
        amounts: c.amounts,
        periodEnd: compareDates(periodEnd, end) > 0 ? end : periodEnd,
        label: `${policy.periodPrefix}${i + 1}`
      };
    })
    .filter(
      (c) => compareDates(c.date, start) >= 0 && compareDates(c.date, end) <= 0
    );
  const isCalendar = policy.yearStartMonth === 1;
  let label;
  if (isCalendar) {
    label = shortened
      ? `${startYear} (${MONTHS_SHORT[start.month - 1]}–${MONTHS_SHORT[end.month - 1]})`
      : String(startYear);
  } else {
    label = `FY ${startYear}–${String(startYear + 1).slice(-2)}`;
  }
  return {
    key: `${policy.id}-${startYear}`,
    policy,
    start,
    end,
    label,
    rangeLabel: `${formatMonth(start)} – ${formatMonth(end)}`,
    shortened: Boolean(shortened),
    credits
  };
}

/**
 * Every leave year from the first policy's start up to the one containing
 * `today`, plus any later year a leave is already booked in. Oldest first.
 */
export function listCycles(today, leaves = []) {
  let last = cycleFor(today);
  for (const leave of leaves) {
    const start = parseIsoDate(leave.startDate);
    const cycle = start && cycleFor(start);
    if (cycle && (!last || compareDates(cycle.start, last.start) > 0)) {
      last = cycle;
    }
  }
  const cycles = [];
  if (!last) {
    return cycles;
  }
  let cursor = POLICIES[0].from;
  while (compareDates(cursor, last.start) <= 0) {
    const cycle = cycleFor(cursor);
    cycles.push(cycle);
    cursor = fromSerial(serial(cycle.end) + 1);
  }
  return cycles;
}

// --------------------------------------------------------------- balances

/** Leaves whose start date falls in the cycle. */
export function leavesIn(cycle, leaves) {
  return leaves.filter((l) => {
    const start = parseIsoDate(l.startDate);
    return (
      start &&
      compareDates(start, cycle.start) >= 0 &&
      compareDates(start, cycle.end) <= 0
    );
  });
}

/** Days of each type used (taken or booked) in a cycle. */
function usedByType(cycle, leaves) {
  const used = {};
  for (const l of leavesIn(cycle, leaves)) {
    used[l.leaveType] = (used[l.leaveType] || 0) + (Number(l.days) || 0);
  }
  return used;
}

/** Everything a cycle credits for one type. */
function entitlementOf(cycle, type) {
  return cycle.credits.reduce((t, c) => t + (c.amounts[type] || 0), 0);
}

/** The policy's leave year after this one, or null when the policy ends. */
function nextCycleOf(cycle) {
  const next = cycleFor(fromSerial(serial(cycle.end) + 1));
  return next && next.policy === cycle.policy ? next : null;
}

/**
 * Days carried into a cycle from the previous leave year of the same
 * policy: { General: 3, Privilege: 9 }. Walks every earlier year of the
 * policy, so a balance can keep rolling on. A year still in progress
 * carries what it will have left once all its credits arrive. Does not
 * depend on today. Empty for a policy without carry forward.
 */
export function carryInto(cycle, leaves) {
  const types = cycle.policy.carryForward || [];
  if (!types.length) {
    return {};
  }
  let carry = {};
  let c = cycleFor(cycle.policy.from);
  while (c && compareDates(c.start, cycle.start) < 0) {
    const used = usedByType(c, leaves);
    const next = {};
    for (const t of types) {
      next[t] = Math.max(
        0,
        round((carry[t] || 0) + entitlementOf(c, t) - (used[t] || 0))
      );
    }
    carry = next;
    c = nextCycleOf(c);
  }
  return carry;
}

/** The leave year that carried-forward days of this cycle move into, or null. */
export function carryTarget(cycle) {
  return cycle.policy.carryForward?.length ? nextCycleOf(cycle) : null;
}

/**
 * Where each leave type of a cycle stands on `today`:
 *   carriedIn    days brought forward from the previous leave year
 *   entitlement  everything the year credits (carry not included)
 *   credited     credits whose date has come
 *   taken        leaves that have started
 *   booked       leaves still ahead
 *   available    carriedIn + credited - taken - booked (negative = over)
 *   carries      true if unused days of this type move to the next year
 *   carryOut     what moves (or, before the year ends, will move) to the
 *                next leave year
 *   lapsed       for a year that has ended, what was left and did not carry
 *   nextCredit   { date, amount } of the next credit still to come, or null
 */
export function cycleBalances(cycle, leaves, today) {
  const mine = leavesIn(cycle, leaves);
  const ended = compareDates(today, cycle.end) > 0;
  const carryIn = carryInto(cycle, leaves);
  const carryTypes = cycle.policy.carryForward || [];
  return cycle.policy.types.map((type) => {
    let entitlement = 0;
    let credited = 0;
    let nextCredit = null;
    for (const c of cycle.credits) {
      const amount = c.amounts[type] || 0;
      entitlement += amount;
      if (compareDates(c.date, today) <= 0) {
        credited += amount;
      } else if (amount && !nextCredit) {
        nextCredit = { date: c.date, amount };
      }
    }
    let taken = 0;
    let booked = 0;
    for (const l of mine) {
      if (l.leaveType !== type) {
        continue;
      }
      const start = parseIsoDate(l.startDate);
      if (compareDates(start, today) <= 0) {
        taken += Number(l.days) || 0;
      } else {
        booked += Number(l.days) || 0;
      }
    }
    const carriedIn = round(carryIn[type] || 0);
    const available = round(carriedIn + credited - taken - booked);
    // Left once every credit of the year has come in.
    const leftAtEnd = Math.max(
      0,
      round(carriedIn + entitlement - taken - booked)
    );
    const carries = carryTypes.includes(type);
    return {
      type,
      ...LEAVE_TYPES[type],
      carriedIn,
      entitlement: round(entitlement),
      credited: round(credited),
      taken: round(taken),
      booked: round(booked),
      used: round(taken + booked),
      available,
      carries,
      carryOut: carries ? leftAtEnd : 0,
      lapsed: ended && !carries ? Math.max(0, available) : 0,
      nextCredit
    };
  });
}

/**
 * What can still be used of each type for a leave starting on `date`:
 * { General: 3, Privilege: 9, "My Day": 0 }. Days carried in, plus credits
 * that have arrived by then, minus every leave of the type in the cycle
 * (taken or booked, before or after `date`). A leave may not take any
 * type below zero, so this is the most it can use.
 */
export function availableOn(cycle, leaves, date) {
  const carryIn = carryInto(cycle, leaves);
  const used = usedByType(cycle, leaves);
  const result = {};
  for (const type of cycle.policy.types) {
    const credited = cycle.credits
      .filter((c) => compareDates(c.date, date) <= 0)
      .reduce((t, c) => t + (c.amounts[type] || 0), 0);
    result[type] = round((carryIn[type] || 0) + credited - (used[type] || 0));
  }
  return result;
}

/** Totals across the types of a cycle. */
export function cycleTotals(balances) {
  const sum = (field) => round(balances.reduce((t, b) => t + b[field], 0));
  return {
    carriedIn: sum("carriedIn"),
    carryOut: sum("carryOut"),
    entitlement: sum("entitlement"),
    credited: sum("credited"),
    taken: sum("taken"),
    booked: sum("booked"),
    used: sum("used"),
    available: sum("available"),
    lapsed: sum("lapsed")
  };
}

function round(n) {
  return Math.round(n * 100) / 100;
}

/**
 * Checks a leave before it is saved (the server checks again):
 * returns a message, or "" when it is fine.
 */
export function leaveProblem({ start, end, leaveType, days }) {
  if (!start || !end) {
    return "Enter the first and last day of the leave.";
  }
  if (compareDates(end, start) < 0) {
    return "The last day cannot be before the first day.";
  }
  const cycle = cycleFor(start);
  if (!cycle) {
    return `No leave policy before ${formatDate(POLICIES[0].from)}.`;
  }
  if (compareDates(end, cycle.end) > 0) {
    return `A leave cannot cross into the next leave year (${cycle.label} ends ${formatDate(
      cycle.end
    )}). Add it as two leaves.`;
  }
  if (leaveType && !cycle.policy.types.includes(leaveType)) {
    return `${LEAVE_TYPES[leaveType]?.label || leaveType} is not part of the ${cycle.policy.name.toLowerCase()}.`;
  }
  if (!(days > 0)) {
    return "Enter how many days of leave this is.";
  }
  if (Math.round(days * 2) !== days * 2) {
    return "Days must be in whole or half days (e.g. 1, 1.5, 2).";
  }
  if (days > calendarDays(start, end)) {
    return `That is more days than the ${formatDays(calendarDays(start, end))} between the dates.`;
  }
  return "";
}

/**
 * Another leave that shares a day with this one, or null. Two half days on
 * the same single date may share it (morning and afternoon).
 */
export function findOverlap({ id, start, end, days }, leaves) {
  for (const l of leaves) {
    if (l.id && l.id === id) {
      continue;
    }
    const ls = parseIsoDate(l.startDate);
    const le = parseIsoDate(l.endDate);
    if (!ls || !le) {
      continue;
    }
    if (compareDates(ls, end) <= 0 && compareDates(start, le) <= 0) {
      const halves =
        compareDates(start, end) === 0 &&
        compareDates(ls, le) === 0 &&
        Number(days) === 0.5 &&
        Number(l.days) === 0.5;
      if (!halves) {
        return l;
      }
    }
  }
  return null;
}

/** Turns an Apex / JS error into one readable message. */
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
