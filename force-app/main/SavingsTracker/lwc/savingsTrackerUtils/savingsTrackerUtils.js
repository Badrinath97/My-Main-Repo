/**
 * Savings maths for the Savings Tracker. Pure functions, no LWC imports, so
 * they are unit tested in isolation (see __tests__).
 *
 * Dates are { year, month (1-12), day } parts, compared through Date.UTC:
 * a deposit date is a calendar day, not an instant, so time zones must not
 * move it. Months are { year, month } parts, keyed as "YYYY-MM".
 */

/**
 * The notes you can put in the jar, largest first. Keys match the
 * SavingsDepositData properties. Colours follow the real notes
 * (₹500 stone grey, ₹200 bright yellow, ₹100 lavender, ₹50 fluorescent
 * blue, ₹20 greenish yellow, ₹10 chocolate brown). They only tint a small
 * swatch: the value is always written next to it, so colour is never the
 * only way to tell notes apart.
 */
export const DENOMINATIONS = [
  { key: "notes500", value: 500, label: "₹500", colour: "#a8a29e" },
  { key: "notes200", value: 200, label: "₹200", colour: "#f59e0b" },
  { key: "notes100", value: 100, label: "₹100", colour: "#a78bfa" },
  { key: "notes50", value: 50, label: "₹50", colour: "#22d3ee" },
  { key: "notes20", value: 20, label: "₹20", colour: "#a3c43a" },
  { key: "notes10", value: 10, label: "₹10", colour: "#92573a" }
];

/** Loose coins are recorded as a rupee amount, not a count. */
export const COINS = { key: "coins", label: "Coins", colour: "#d4a017" };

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

const MS_PER_DAY = 86400000;
const LOCALE = "en-IN"; // rupee notes: Indian digit grouping (1,00,000)

// ------------------------------------------------------------------ notes

function count(value) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

/** Rupee value of a deposit's notes and coins. */
export function depositTotal(deposit = {}) {
  return (
    DENOMINATIONS.reduce((sum, d) => sum + d.value * count(deposit[d.key]), 0) +
    count(deposit.coins)
  );
}

/** How many notes (not coins) are in a deposit. */
export function noteCount(deposit = {}) {
  return DENOMINATIONS.reduce((sum, d) => sum + count(deposit[d.key]), 0);
}

/**
 * Notes in one or more deposits, added up per denomination, largest first.
 * Only denominations that are present; coins last, as an amount.
 */
export function breakdown(deposits = []) {
  const rows = DENOMINATIONS.map((d) => {
    const total = deposits.reduce((sum, dep) => sum + count(dep[d.key]), 0);
    return { ...d, count: total, amount: total * d.value };
  }).filter((row) => row.count > 0);
  const coins = deposits.reduce((sum, dep) => sum + count(dep.coins), 0);
  if (coins > 0) {
    rows.push({ ...COINS, count: null, amount: coins });
  }
  return rows;
}

/**
 * Splits an amount into the fewest notes (largest first); what is left
 * below ₹10 goes to coins. 2,780 -> 5 x 500, 1 x 200, 1 x 50, 1 x 20, 1 x 10.
 */
export function splitIntoNotes(amount) {
  let left = Math.max(0, Math.floor(count(amount)));
  const result = {};
  for (const d of DENOMINATIONS) {
    result[d.key] = Math.floor(left / d.value);
    left -= result[d.key] * d.value;
  }
  result.coins = left;
  return result;
}

// ------------------------------------------------------ the jar, net

/**
 * What a withdrawal can be used for. Values match the Category__c picklist;
 * the emoji is decoration only (the label is always shown).
 */
export const CATEGORIES = [
  { value: "Medical", label: "Medical", icon: "🏥" },
  { value: "Family", label: "Family", icon: "👪" },
  { value: "Home and repairs", label: "Home and repairs", icon: "🔧" },
  { value: "Bills", label: "Bills", icon: "🧾" },
  { value: "Travel", label: "Travel", icon: "🚌" },
  { value: "Education", label: "Education", icon: "🎓" },
  { value: "Other", label: "Other", icon: "📦" }
];

export function categoryIcon(value) {
  return (CATEGORIES.find((c) => c.value === value) || {}).icon || "💸";
}

/** All record keys: the notes, then coins. */
const COUNT_KEYS = [...DENOMINATIONS.map((d) => d.key), COINS.key];

/**
 * What is in the jar: every deposit's notes added, every withdrawal's taken
 * away, per key ({ notes500: 12, ..., coins: 30 }). Optionally leaves out
 * one record by id (the one being edited).
 */
export function jarCounts(records = [], skipId = null) {
  const jar = Object.fromEntries(COUNT_KEYS.map((k) => [k, 0]));
  for (const rec of records) {
    if (skipId && rec.id === skipId) {
      continue;
    }
    const sign = rec.isWithdrawal ? -1 : 1;
    for (const key of COUNT_KEYS) {
      jar[key] += sign * count(rec[key]);
    }
  }
  return jar;
}

/** jarCounts as breakdown rows (only what is left, largest note first). */
export function jarBreakdown(records = []) {
  return breakdown([jarCounts(records)]);
}

/**
 * Like splitIntoNotes, but only from the notes available in the jar:
 * largest first, then coins for the rest. Returns null when the jar cannot
 * make the amount exactly.
 */
export function takeFromJar(amount, available = {}) {
  let left = Math.max(0, Math.floor(count(amount)));
  const result = {};
  for (const d of DENOMINATIONS) {
    result[d.key] = Math.min(
      Math.floor(left / d.value),
      Math.max(0, count(available[d.key]))
    );
    left -= result[d.key] * d.value;
  }
  const coins = Math.max(0, count(available.coins));
  if (left > coins) {
    return null;
  }
  result.coins = left;
  return result;
}

// ------------------------------------------------------------------ dates

/** Today's local calendar date as parts. */
export function todayParts(now = new Date()) {
  return {
    year: now.getFullYear(),
    month: now.getMonth() + 1,
    day: now.getDate()
  };
}

/** "2026-12-21" -> parts, or null for anything that is not a real date. */
export function parseIsoDate(value) {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(value || "");
  if (!match) {
    return null;
  }
  const parts = {
    year: Number(match[1]),
    month: Number(match[2]),
    day: Number(match[3])
  };
  return parts.month >= 1 &&
    parts.month <= 12 &&
    parts.day >= 1 &&
    parts.day <= daysInMonth(parts.year, parts.month)
    ? parts
    : null;
}

export function toIsoDate({ year, month, day = 1 }) {
  const pad = (n) => String(n).padStart(2, "0");
  return `${year}-${pad(month)}-${pad(day)}`;
}

/** Days in a month (1-12), leap years included. */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

function utc({ year, month, day = 1 }) {
  return Date.UTC(year, month - 1, day);
}

/** Negative, 0 or positive, like a sort comparator. */
export function compareDates(a, b) {
  return utc(a) - utc(b);
}

/** "2026-12" for any parts with a year and month. */
export function monthKey({ year, month }) {
  return `${year}-${String(month).padStart(2, "0")}`;
}

/** The month n months after (or before, for negative n) the given one. */
export function addMonths({ year, month }, n) {
  const index = year * 12 + (month - 1) + n;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** -1, 0 or 1: is month a before, the same as, or after month b? */
export function compareMonths(a, b) {
  return Math.sign(a.year * 12 + a.month - (b.year * 12 + b.month));
}

export function monthLabel({ year, month }) {
  return `${MONTHS[month - 1]} ${year}`;
}

export function shortMonth(month) {
  return MONTHS[month - 1].slice(0, 3);
}

/** "21 Dec 2026" */
export function formatDate(parts) {
  return parts ? `${parts.day} ${shortMonth(parts.month)} ${parts.year}` : "";
}

/** Days left in today's month, today included (31 Dec -> 1). */
export function daysLeftInMonth(today) {
  return daysInMonth(today.year, today.month) - today.day + 1;
}

/** Days between two dates, (b - a). */
export function daysBetween(a, b) {
  return Math.round((utc(b) - utc(a)) / MS_PER_DAY);
}

// ---------------------------------------------------------- goal progress

/** Saved as a whole percent of the target (can pass 100); null with no goal. */
export function progressPercent(saved, target) {
  const goal = count(target);
  if (goal <= 0) {
    return null;
  }
  return Math.floor((count(saved) / goal) * 100);
}

/**
 * Where a month stands against its goal:
 *  - none:     no goal set
 *  - reached:  saved at least the goal
 *  - missed:   the month is over and the goal was not reached
 *  - upcoming: a future month with a goal planned
 *  - active:   this month, still saving
 */
export function goalStatus({ saved, target }, month, today) {
  const goal = count(target);
  if (goal <= 0) {
    return "none";
  }
  if (count(saved) >= goal) {
    return "reached";
  }
  const when = compareMonths(month, today);
  if (when < 0) {
    return "missed";
  }
  return when > 0 ? "upcoming" : "active";
}

/**
 * What it takes to reach this month's goal: the amount still to save and,
 * for the current month, how much per day / per week from today on.
 */
export function savingPace({ saved, target }, month, today) {
  const remaining = Math.max(0, count(target) - count(saved));
  const when = compareMonths(month, today);
  const daysLeft =
    when === 0
      ? daysLeftInMonth(today)
      : when > 0
        ? daysInMonth(month.year, month.month)
        : 0;
  return {
    remaining,
    daysLeft,
    perDay: daysLeft > 0 ? Math.ceil(remaining / daysLeft) : 0,
    perWeek: daysLeft > 0 ? Math.ceil((remaining / daysLeft) * 7) : 0
  };
}

/**
 * Consecutive months, up to now, whose goal was reached. This month counts
 * once its goal is reached; until then the streak is still alive from last
 * month, so the 1st of the month does not "break" it.
 * byKey maps "YYYY-MM" -> { saved, target }.
 */
export function goalStreak(byKey, today) {
  const reached = (m) => {
    const rec = byKey.get(monthKey(m));
    return (
      !!rec && count(rec.target) > 0 && count(rec.saved) >= count(rec.target)
    );
  };
  let month = { year: today.year, month: today.month };
  if (!reached(month)) {
    month = addMonths(month, -1);
  }
  let streak = 0;
  while (reached(month)) {
    streak += 1;
    month = addMonths(month, -1);
  }
  return streak;
}

// ----------------------------------------------------------------- format

const moneyFormatters = new Map();

/** "₹12,500" (Indian grouping); paise only when there are any. */
export function formatMoney(value, currencyCode = "INR") {
  const currency = currencyCode || "INR";
  let formatter = moneyFormatters.get(currency);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      });
    } catch {
      // An invalid code typed in App Builder: fall back to rupees.
      formatter = new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency: "INR",
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      });
    }
    moneyFormatters.set(currency, formatter);
  }
  return formatter.format(count(value));
}

export function formatNumber(value) {
  return new Intl.NumberFormat(LOCALE).format(count(value));
}

/** "1 note", "3 notes" */
export function plural(n, word) {
  return `${formatNumber(n)} ${word}${n === 1 ? "" : "s"}`;
}

/** A readable message from an Apex / LDS / JS error (or a list of them). */
export function reduceErrors(errors) {
  const list = Array.isArray(errors) ? errors : [errors];
  return (
    list
      .filter(Boolean)
      .map((e) => {
        if (Array.isArray(e.body)) {
          return e.body.map((b) => b.message).join(", ");
        }
        if (e.body?.pageErrors?.length) {
          return e.body.pageErrors.map((p) => p.message).join(", ");
        }
        if (e.body?.fieldErrors) {
          const messages = Object.values(e.body.fieldErrors)
            .flat()
            .map((f) => f.message);
          if (messages.length) {
            return messages.join(", ");
          }
        }
        return e.body?.message || e.message || String(e);
      })
      .filter(Boolean)
      .join(", ") || "Something went wrong."
  );
}

const shortMoneyFormatters = new Map();

/** Compact money for chart labels: "₹8K", "₹1.2L". */
export function formatMoneyShort(value, currencyCode = "INR") {
  const currency = currencyCode || "INR";
  let formatter = shortMoneyFormatters.get(currency);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
        notation: "compact",
        maximumFractionDigits: 1
      });
    } catch {
      formatter = new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency: "INR",
        notation: "compact",
        maximumFractionDigits: 1
      });
    }
    shortMoneyFormatters.set(currency, formatter);
  }
  return formatter.format(count(value));
}

/** A round axis maximum at or above value: 1, 2, 2.5 or 5 times a power of ten. */
export function niceCeiling(value) {
  const v = count(value);
  if (v <= 0) {
    return 0;
  }
  const power = 10 ** Math.floor(Math.log10(v));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * power >= v);
  return step * power;
}
