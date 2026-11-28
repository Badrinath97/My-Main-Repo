/**
 * Shared constants and helpers for the Expense Tracker components.
 * Import with: import { ... } from 'c/expenseTrackerUtils';
 */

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

/** Must match ExpenseOptionData.KIND_*. */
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

/** Summary tiles that act as quick filters ("focus"). */
export const FOCUS = Object.freeze({
  INCOME: KIND.INCOME,
  SPENT: KIND.SPENT,
  SAVED: KIND.SAVED,
  CREDIT: "credit"
});

/**
 * Panels on the Insights view. Each one renders a summary breakdown with the
 * generic c-expense-breakdown component; add or reorder entries freely.
 *   source    : ExpenseSummaryData property holding the buckets
 *   dimension : filter applied when a row is clicked (category, paymentMethod, accountId, tag)
 *   focus     : quick filter applied together with the dimension
 */
export const INSIGHT_PANELS = Object.freeze([
  {
    key: "spendingByCategory",
    title: "Spending by category",
    iconName: "utility:cart",
    dimension: "category",
    focus: FOCUS.SPENT,
    showBudget: true,
    emptyMessage: "No spending yet this month."
  },
  {
    key: "outflowByPaymentMethod",
    title: "Paid with",
    iconName: "utility:identity",
    dimension: "paymentMethod",
    focus: "",
    emptyMessage: "Nothing paid yet this month."
  },
  {
    key: "outflowByAccount",
    title: "Spent from account",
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
    iconName: "utility:topic",
    dimension: "tag",
    focus: FOCUS.SPENT,
    emptyMessage: "Tag transactions (e.g. a person or trip) to see them here."
  }
]);

// ------------------------------------------------------------------ parsing

/** "Expense, Income , " -> ['Expense', 'Income'] */
export function parseList(value) {
  if (Array.isArray(value)) {
    return value.filter(Boolean);
  }
  return (value || "")
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);
}

/** True when the list is empty (no restriction) or contains the value. */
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

/** Transaction type values whose kind matches the focus (income/spent/saved). */
export function typesForFocus(config, focus) {
  if (!config || !focus || focus === FOCUS.CREDIT) {
    return [];
  }
  return (config.transactionTypes || [])
    .filter((t) => t.kind === focus)
    .map((t) => t.value);
}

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
 * configuration), optionally only those of one tile.
 */
export function separateCategories(config, tileName) {
  return (config?.categories || [])
    .filter((c) => {
      return tileName ? c.summaryTile === tileName : Boolean(c.summaryTile);
    })
    .map((c) => c.value);
}

/** Distinct summary tile names, in category order. */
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

const currencyFormatters = new Map();

/** 1078.82 -> "₹1,078.82", 2000 -> "₹2,000" (user locale and currency). */
export function formatCurrency(value, currencyCode) {
  const amount = Number(value) || 0;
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

/** Clamp to 0-100 for bar widths. */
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

/** Local date -> "YYYY-MM-DD" (no UTC shift). */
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

/** { year, month } moved by delta months (month is 1-12). */
export function shiftMonth(year, month, delta) {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** First and last day of a month as ISO strings. */
export function monthBounds(year, month) {
  const last = new Date(year, month, 0).getDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(last)}`
  };
}

export function isIsoInMonth(iso, year, month) {
  return typeof iso === "string" && iso.startsWith(`${year}-${pad(month)}-`);
}

/** Date-only values are read as UTC so they never shift a day. */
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

export function debounce(fn, wait = 300) {
  let timer;
  return (...args) => {
    clearTimeout(timer);
    // eslint-disable-next-line @lwc/lwc/no-async-operation
    timer = setTimeout(() => fn(...args), wait);
  };
}

/** Turns LDS / Apex / JS errors into a single readable message. */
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
