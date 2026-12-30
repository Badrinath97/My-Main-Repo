/**
 * Shared constants and helpers for the Expense Tracker components.
 * Import with: import { ... } from 'c/expenseTrackerUtils';
 *
 * A service module (no template) so every component formats money, dates and
 * filters the same way, and the pure functions can be unit tested in Jest.
 * String constants that mirror Apex values must stay in sync with the Apex
 * class named next to them.
 */

// The user's Salesforce locale/currency, so numbers follow their settings
// (e.g. en-IN gives 1,00,000 grouping) without hard-coding a format.
import LOCALE from "@salesforce/i18n/locale";
import CURRENCY from "@salesforce/i18n/currency";

/** Views of the container, in display order. Instances pick a subset via visibleViews. */
export const VIEWS = Object.freeze([
  { value: "daily", label: "Daily", iconName: "utility:date_input" },
  { value: "insights", label: "Insights", iconName: "utility:chart" },
  {
    value: "accounts",
    label: "Cards & Accounts",
    iconName: "utility:moneybag"
  },
  { value: "year", label: "Year", iconName: "utility:event" }
]);

/**
 * Must match ExpenseOptionData.KIND_*. A "kind" is how an entry counts in
 * totals; Apex derives it from configuration (type cash flow + savings flag +
 * category Summary Tile), so the UI never hard-codes type names.
 */
export const KIND = Object.freeze({
  INCOME: "income",
  SPENT: "spent",
  SAVED: "saved",
  TRANSFER: "transfer",
  /** In a category with its own summary tile (e.g. Home-Salary). */
  SEPARATE: "separate"
});

/** Must match ExpenseOptionData.FLOW_*. */
export const CASH_FLOW = Object.freeze({
  INFLOW: "Inflow",
  OUTFLOW: "Outflow",
  TRANSFER: "Transfer"
});

/** Must match ExpenseFilterData.NONE: filter value for "no category / no method". */
export const NONE = "__none__";

/**
 * Summary tiles that act as quick filters ("focus"). Income/Spent/Saved reuse
 * the KIND values so typesForFocus can match them directly. Category and tag
 * tiles are dynamic, so they use prefixed values instead (see tileFocus and
 * tagFocus below) rather than entries here.
 */
export const FOCUS = Object.freeze({
  INCOME: KIND.INCOME,
  SPENT: KIND.SPENT,
  SAVED: KIND.SAVED,
  CREDIT: "credit",
  // The Spent tile: spending NOT paid by credit card (card spending has its
  // own tile). Insights rows keep using SPENT, which includes card spending,
  // so their lists still add up to their totals.
  SPENT_NO_CREDIT: "spent-no-credit"
});

/**
 * Panels on the Insights view. Each one renders a summary breakdown with the
 * generic c-expense-breakdown component; add or reorder entries freely.
 *   key       : ExpenseSummaryData property holding the buckets
 *   subtitle  : optional one-line note under the title, for panels whose total
 *               differs from a tile (e.g. spending incl. credit cards)
 *   dimension : filter applied when a row is clicked (category, paymentMethod, accountId, tag)
 *   focus     : quick filter applied together with the dimension, so the list
 *               matches the row (e.g. "Food" under spending shows only spent Food)
 * Payment method / account panels use no focus because they cover spending
 * and savings together.
 */
export const INSIGHT_PANELS = Object.freeze([
  {
    key: "spendingByCategory",
    title: "Spending by category",
    subtitle: "All spending, credit cards included",
    iconName: "utility:cart",
    dimension: "category",
    focus: FOCUS.SPENT,
    showBudget: true,
    emptyMessage: "No spending yet this month."
  },
  {
    key: "outflowByPaymentMethod",
    title: "Paid with",
    subtitle: "All money out, not just spending",
    iconName: "utility:identity",
    dimension: "paymentMethod",
    focus: "",
    emptyMessage: "Nothing paid yet this month."
  },
  {
    key: "outflowByAccount",
    title: "Spent from account",
    subtitle: "All money out, not just spending",
    iconName: "utility:company",
    dimension: "accountId",
    focus: "",
    emptyMessage: "No spending linked to an account yet."
  },
  {
    key: "savingsByCategory",
    title: "Savings & investments",
    iconName: "utility:trending",
    dimension: "category",
    focus: FOCUS.SAVED,
    emptyMessage: "Nothing set aside yet this month."
  },
  {
    key: "incomeByCategory",
    title: "Income",
    iconName: "utility:moneybag",
    dimension: "category",
    focus: FOCUS.INCOME,
    emptyMessage: "No income recorded this month."
  },
  {
    key: "spendingByTag",
    title: "By tag",
    subtitle: "Tagged spending",
    iconName: "utility:topic",
    dimension: "tag",
    focus: FOCUS.SPENT,
    emptyMessage: "Tag transactions (e.g. a person or trip) to see them here."
  }
]);

// ------------------------------------------------------------------ parsing

/**
 * "Expense, Income , " -> ['Expense', 'Income']
 * App Builder only has String properties, so multi-value settings are
 * comma-separated; arrays are accepted too so callers need not care.
 */
export function parseList(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }
  return (value || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/**
 * True when the list is empty (no restriction) or contains the value.
 * Same rule as ExpenseOptionData.isAvailableFor in Apex ("Applies To" blank =
 * everywhere), so UI options and server validation agree.
 */
export function isAllowed(list, value) {
  return !list || list.length === 0 || list.includes(value);
}

/** [{ value, label }] -> combobox options, optionally with a leading "all"/"none" entry. */
export function toOptions(options, firstLabel, firstValue = "") {
  const mapped = (options || []).map(({ label, value }) => ({ label, value }));
  return firstLabel
    ? [{ label: firstLabel, value: firstValue }, ...mapped]
    : mapped;
}

export function findOption(options, value) {
  return (options || []).find((o) => o.value === value);
}

/**
 * Transaction type values whose kind matches the focus (income/spent/saved).
 * Empty for credit and for tile/tag focus values: those filter by other fields
 * (creditOnly, categories, tag), and an empty list means "all types" in Apex.
 */
export function typesForFocus(config, focus) {
  if (!config || !focus || focus === FOCUS.CREDIT) {
    return [];
  }
  return (config.transactionTypes || [])
    .filter((t) => t.kind === focus)
    .map((t) => t.value);
}

// Focus is a single string (one tile active at a time), so dynamic tiles are
// encoded with a prefix. The prefixes cannot collide with the fixed FOCUS values.
const TILE_FOCUS_PREFIX = "tile:";

/** Focus value for a category summary tile, e.g. "tile:Home-Salary". */
export function tileFocus(tileName) {
  return `${TILE_FOCUS_PREFIX}${tileName}`;
}

/** The tile name of a tile focus, or null for any other focus. */
export function tileOfFocus(focus) {
  return typeof focus === "string" && focus.startsWith(TILE_FOCUS_PREFIX)
    ? focus.slice(TILE_FOCUS_PREFIX.length)
    : null;
}

const TAG_FOCUS_PREFIX = "tag:";

/** Focus value for a tag tile, e.g. "tag:Bujji". */
export function tagFocus(tag) {
  return `${TAG_FOCUS_PREFIX}${tag}`;
}

/** The tag of a tag focus, or null for any other focus. */
export function tagOfFocus(focus) {
  return typeof focus === "string" && focus.startsWith(TAG_FOCUS_PREFIX)
    ? focus.slice(TAG_FOCUS_PREFIX.length)
    : null;
}

/**
 * Category values that have their own summary tile (Summary Tile in
 * configuration), optionally only those of one tile. Used both to list a
 * tile's entries and to exclude them from the Spent/Saved lists, mirroring
 * how Apex keeps them out of those totals.
 */
export function separateCategories(config, tileName) {
  return (config?.categories || [])
    .filter((c) => {
      return tileName ? c.summaryTile === tileName : Boolean(c.summaryTile);
    })
    .map((c) => c.value);
}

/** Distinct summary tile names, in category order (several categories may share one tile). */
export function summaryTileNames(config) {
  return [
    ...new Set(
      (config?.categories || []).map((c) => c.summaryTile).filter(Boolean)
    )
  ];
}

/**
 * Narrows the configuration to an instance's allowed transaction types and
 * payment methods; categories follow the remaining types.
 * Done client-side from the one cached config, so several differently scoped
 * instances on a page share a single getConfig call.
 */
export function scopeConfig(config, allowedTypes, allowedMethods) {
  if (!config) {
    return undefined;
  }
  const transactionTypes = (config.transactionTypes || []).filter((t) =>
    isAllowed(allowedTypes, t.value)
  );
  const typeValues = transactionTypes.map((t) => t.value);
  return {
    ...config,
    transactionTypes,
    paymentMethods: (config.paymentMethods || []).filter((m) =>
      isAllowed(allowedMethods, m.value)
    ),
    categories: (config.categories || []).filter(
      (c) =>
        !c.appliesTo?.length || c.appliesTo.some((t) => typeValues.includes(t))
    )
  };
}

// ---------------------------------------------------------------- formatting

// Intl.NumberFormat is relatively expensive to build and a month can render
// hundreds of amounts, so one formatter per locale+currency is cached.
const currencyFormatters = new Map();

/**
 * 1078.82 -> "₹1,078.82", 2000 -> "₹2,000" (user locale and currency).
 * Whole amounts drop ".00" to read like the source spreadsheet.
 */
export function formatCurrency(value, currencyCode) {
  const amount = Number(value) || 0;
  // Instance property (e.g. INR) first, then the user's Salesforce currency.
  const currency = currencyCode || CURRENCY || "USD";
  const key = `${LOCALE}|${currency}`;
  let formatter = currencyFormatters.get(key);
  if (!formatter) {
    try {
      formatter = new Intl.NumberFormat(LOCALE, {
        style: "currency",
        currency,
        minimumFractionDigits: 0,
        maximumFractionDigits: 2
      });
    } catch {
      // An invalid ISO code typed in App Builder throws; show plain numbers
      // rather than breaking the whole component.
      formatter = new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 });
    }
    currencyFormatters.set(key, formatter);
  }
  return formatter.format(amount);
}

/** 42.456 -> "42%" */
export function formatPercent(value) {
  return `${Math.round(Number(value) || 0)}%`;
}

/** Clamp to 0-100 for bar widths (over-budget shows a full bar, not an overflow). */
export function clampPercent(value) {
  return Math.max(0, Math.min(100, Number(value) || 0));
}

/** Inline style for a bar segment of the given percentage and colour. */
export function barStyle(percent, color) {
  const width = `width: ${clampPercent(percent)}%;`;
  return color ? `${width} background: ${color};` : width;
}

// --------------------------------------------------------------------- dates

const pad = (n) => String(n).padStart(2, "0");

/**
 * Local date -> "YYYY-MM-DD" (no UTC shift). toISOString() would convert to
 * UTC and give yesterday's date for IST users before 5:30 am.
 * Dates travel as ISO strings because Apex Date fields serialise that way.
 */
export function toIsoDate(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

export function todayIso() {
  return toIsoDate(new Date());
}

export function todayParts() {
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}

/**
 * { year, month } moved by delta months (month is 1-12). Counting months
 * since year 0 handles year boundaries without special cases.
 */
export function shiftMonth(year, month, delta) {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** First and last day of a month as ISO strings. */
export function monthBounds(year, month) {
  // Day 0 of the next month is the last day of this one (handles leap years).
  const last = new Date(year, month, 0).getDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(last)}`
  };
}

// String prefix check: avoids Date parsing and its time-zone pitfalls.
export function isIsoInMonth(iso, year, month) {
  return typeof iso === "string" && iso.startsWith(`${year}-${pad(month)}-`);
}

/**
 * Date-only values are read as UTC (and formatted with timeZone UTC below) so
 * they never shift a day, whatever the browser's time zone.
 */
function utcDate(iso) {
  return new Date(`${iso}T00:00:00Z`);
}

function formatUtc(iso, options) {
  if (!iso) {
    return "";
  }
  const date = utcDate(iso);
  if (Number.isNaN(date.getTime())) {
    return "";
  }
  return new Intl.DateTimeFormat(LOCALE, {
    ...options,
    timeZone: "UTC"
  }).format(date);
}

/** "September 2026" */
export function formatMonthLabel(year, month) {
  return formatUtc(`${year}-${pad(month)}-01`, {
    month: "long",
    year: "numeric"
  });
}

/** "Sep" */
export function formatMonthShort(month) {
  return formatUtc(`2000-${pad(month)}-01`, { month: "short" });
}

/** "2026-09-07" -> { day: "07", weekday: "Mon", full: "Monday, 7 September 2026" } */
export function formatDayParts(iso) {
  return {
    day: iso ? iso.slice(8, 10) : "",
    weekday: formatUtc(iso, { weekday: "short" }),
    full: formatUtc(iso, {
      weekday: "long",
      day: "numeric",
      month: "long",
      year: "numeric"
    })
  };
}

/** "5 Dec" */
export function formatShortDate(iso) {
  return formatUtc(iso, { day: "numeric", month: "short" });
}

// -------------------------------------------------------------------- misc

/** Delays fn until typing pauses, so the search box doesn't call Apex per keystroke. */
export function debounce(fn, wait = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    // A timer is the point of a debounce, hence the lint exception.
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    timer = setTimeout(() => fn(...args), wait);
  };
}

/**
 * Turns LDS / Apex / JS errors into a single readable message. Covers the
 * shapes Salesforce returns: AuraHandledException (body.message), DML
 * validation rules (pageErrors / fieldErrors), arrays of errors, plain JS errors.
 */
export function reduceErrors(errors) {
  const list = Array.isArray(errors) ? errors : [errors];
  return list
    .filter(Boolean)
    .map((error) => {
      if (Array.isArray(error.body)) {
        return error.body.map((e) => e.message).join(", ");
      }
      if (error.body?.pageErrors?.length) {
        return error.body.pageErrors.map((e) => e.message).join(", ");
      }
      if (error.body?.fieldErrors) {
        const fieldMessages = Object.values(error.body.fieldErrors)
          .flat()
          .map((e) => e.message);
        if (fieldMessages.length) {
          return fieldMessages.join(", ");
        }
      }
      if (typeof error.body?.message === "string") {
        return error.body.message;
      }
      if (typeof error.message === "string") {
        return error.message;
      }
      return error.statusText || "Unknown error";
    })
    .join(", ");
}
