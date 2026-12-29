/**
 * Rate maths, chart layout and formatting for the Exchange Rate Tracker. Pure
 * functions, no LWC imports, so they are unit tested in isolation.
 *
 * A rate is an ExchangeRateData from Apex: rupees per dollar, with rateDate as
 * "YYYY-MM-DD".
 */

const INDIA = "Asia/Kolkata";
const MS_PER_DAY = 86400000;

/** Each rate with the change since the one before it (null for the first). */
export function withChanges(rates) {
  return rates.map((r, i) => {
    const previous = rates[i - 1];
    return {
      ...r,
      change: previous
        ? {
            amount: r.rate - previous.rate,
            percent: (r.rate / previous.rate - 1) * 100,
            since: previous.rateDate
          }
        : null
    };
  });
}

/** The rates in the `days` days up to the newest one. */
export function lastDays(rates, days) {
  if (!rates.length) {
    return [];
  }
  const newest = dayNumber(rates[rates.length - 1].rateDate);
  return rates.filter((r) => dayNumber(r.rateDate) >= newest - days);
}

function dayNumber(iso) {
  return Date.parse(`${iso}T00:00:00Z`) / MS_PER_DAY;
}

// ------------------------------------------------------------------ chart

/** Round axis values around the data, e.g. 92 and 93.58 -> 92, 92.5, ... 94. */
export function niceTicks(min, max) {
  const spread = max - min || Math.max(max * 0.02, 1);
  const rough = spread / 4;
  const power = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 5, 10].map((n) => n * power).find((s) => s >= rough);
  const first = Math.floor(min / step);
  const last = Math.max(Math.ceil(max / step), first + 1);
  const ticks = [];
  for (let i = first; i <= last; i++) {
    ticks.push(Number((i * step).toFixed(6)));
  }
  return ticks;
}

/**
 * Line chart layout in percent of the plot area (0, 0 is the top left), so it
 * fits any width. Days without a rate keep their space on the time axis.
 */
export function chartLayout(rates) {
  if (rates.length < 2) {
    return null;
  }
  const values = rates.map((r) => r.rate);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0];
  const height = ticks[ticks.length - 1] - low;
  const firstDay = dayNumber(rates[0].rateDate);
  const width = dayNumber(rates[rates.length - 1].rateDate) - firstDay;
  const yOf = (value) => 100 - ((value - low) / height) * 100;
  const points = rates.map((rate) => ({
    rate,
    x: ((dayNumber(rate.rateDate) - firstDay) / width) * 100,
    y: yOf(rate.rate)
  }));
  return {
    points,
    path: points
      .map((p, i) => `${i ? "L" : "M"}${p.x.toFixed(2)} ${p.y.toFixed(2)}`)
      .join(" "),
    ticks: ticks.map((value) => ({ value, y: yOf(value) }))
  };
}

/** Index of the point closest to x (percent of the width). */
export function nearestPoint(points, x) {
  let best = 0;
  points.forEach((p, i) => {
    if (Math.abs(p.x - x) < Math.abs(points[best].x - x)) {
      best = i;
    }
  });
  return best;
}

// ------------------------------------------------------------- formatting

const twoDecimals = new Intl.NumberFormat("en-IN", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

/** 93.58 -> "₹93.58", 935800 -> "₹9,35,800.00". */
export function formatInr(value) {
  return `₹${twoDecimals.format(value)}`;
}

/** 1 up, -1 down, 0 when unknown or less than a paisa. */
export function direction(change) {
  return !change || Math.abs(change.amount) < 0.005
    ? 0
    : Math.sign(change.amount);
}

/** "▲ ₹0.08 (+0.09%)" or "No change". */
export function formatChange(change) {
  const sign = direction(change);
  if (!sign) {
    return "No change";
  }
  const percent = Math.abs(change.percent).toFixed(2);
  return `${sign < 0 ? "▼" : "▲"} ${formatInr(Math.abs(change.amount))} (${sign < 0 ? "−" : "+"}${percent}%)`;
}

/** "2026-12-26" -> "26 Dec 2026", or "26 Dec" without the year. */
export function formatDate(iso, withYear = true) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    day: "numeric",
    month: "short",
    ...(withYear && { year: "numeric" })
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** "1995-01-01" -> "Jan 1995". */
export function formatMonth(iso) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "UTC",
    month: "short",
    year: "numeric"
  }).format(new Date(`${iso}T00:00:00Z`));
}

/** An Apex Datetime -> "26 Dec, 5:30 pm" in Indian time. */
export function formatDateTime(value) {
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: INDIA,
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    hour12: true
  }).format(new Date(value));
}

/**
 * Typed text -> a number, ignoring ₹, $, commas and spaces ("₹1,000").
 * null when blank, NaN when it is not a number.
 */
export function parseNumber(text) {
  const clean = String(text ?? "").replace(/[₹$,\s]/g, "");
  if (!clean) {
    return null;
  }
  return /^\d*\.?\d+$|^\d+\.$/.test(clean) ? Number(clean) : NaN;
}

/** One readable message from an Apex, network or JavaScript error. */
export function reduceErrors(error) {
  const body = error?.body;
  if (Array.isArray(body)) {
    return body.map((b) => b.message).join(", ");
  }
  return body?.message || error?.message || String(error);
}
