/**
 * Rate maths, chart layout and formatting for the Metal Rate Tracker. Pure
 * functions, no LWC imports, so they are unit tested in isolation.
 *
 * A rate is a MetalRateData from Apex: rupees per gram of pure metal (24K
 * gold), with rateDate as "YYYY-MM-DD".
 */

export const GOLD = "Gold";
export const SILVER = "Silver";
export const PLATINUM = "Platinum";

/**
 * Everything that differs between metals. To add one: an entry here, a tone in
 * both stylesheets, a Metal__c value, a symbol in MetalRateClient and a
 * Metal_Rate_Setting record. A fourth metal also needs a lower HISTORY_DAYS in
 * MetalRateService, to stay under the callout limit.
 *   purities, weights  rows and columns of the price table on its card
 *   history            price columns in the table of past rates
 */
export const METAL_INFO = {
  [GOLD]: {
    title: "Gold 24K",
    tone: "tone_gold",
    rateLabel: "24K gold rate for 1 gram (₹)",
    example: "e.g. 12,726",
    purities: [
      { label: "24K", share: 1 },
      { label: "22K", share: 22 / 24 },
      { label: "18K", share: 18 / 24 }
    ],
    weights: [
      { label: "1 g", grams: 1 },
      { label: "8 g", grams: 8 },
      { label: "10 g", grams: 10 }
    ],
    history: [
      { label: "24K per g", factor: 1 },
      { label: "22K per g", factor: 22 / 24 },
      { label: "18K per g", factor: 18 / 24 }
    ]
  },
  [SILVER]: {
    title: "Silver",
    tone: "tone_silver",
    rateLabel: "Silver rate for 1 gram (₹)",
    example: "e.g. 165",
    purities: [{ label: "Silver", share: 1 }],
    weights: [
      { label: "1 g", grams: 1 },
      { label: "10 g", grams: 10 },
      { label: "100 g", grams: 100 },
      { label: "1 kg", grams: 1000 }
    ],
    history: [
      { label: "Per g", factor: 1 },
      { label: "Per kg", factor: 1000 }
    ]
  },
  [PLATINUM]: {
    title: "Platinum",
    tone: "tone_platinum",
    rateLabel: "Platinum rate for 1 gram (₹)",
    example: "e.g. 4,117",
    purities: [{ label: "Platinum", share: 1 }],
    weights: [
      { label: "1 g", grams: 1 },
      { label: "10 g", grams: 10 },
      { label: "100 g", grams: 100 }
    ],
    history: [
      { label: "Per g", factor: 1 },
      { label: "Per 10 g", factor: 10 }
    ]
  }
};
export const METALS = Object.keys(METAL_INFO);

const INDIA = "Asia/Kolkata";
const MS_PER_DAY = 86400000;

/** { weights: ["1 g", ...], rows: [{ label, prices: [...] }] } */
export function priceTable(metal, ratePerGram) {
  const { purities, weights } = METAL_INFO[metal];
  return {
    weights: weights.map((w) => w.label),
    rows: purities.map((p) => ({
      label: p.label,
      prices: weights.map((w) => ratePerGram * p.share * w.grams)
    }))
  };
}

/**
 * One metal's rates, oldest first, each with the change since the last day
 * before it that has a rate (null for the first).
 */
export function ratesFor(rates, metal) {
  let previous = null;
  return rates
    .filter((r) => r.metal === metal)
    .map((r) => {
      const change = previous
        ? {
            amount: r.ratePerGram - previous.ratePerGram,
            percent: (r.ratePerGram / previous.ratePerGram - 1) * 100,
            since: previous.rateDate
          }
        : null;
      previous = r;
      return { ...r, change };
    });
}

/** The rates in the `days` days up to the newest one. */
export function lastDays(rates, days) {
  if (!rates.length) {
    return [];
  }
  const newest = dayNumber(rates[rates.length - 1].rateDate);
  return rates.filter((r) => dayNumber(r.rateDate) > newest - days);
}

function dayNumber(iso) {
  return Date.parse(`${iso}T00:00:00Z`) / MS_PER_DAY;
}

/** Today in India as "YYYY-MM-DD": the day the rates belong to. */
export function todayInIndia(now = new Date()) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: INDIA,
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(now);
}

// ------------------------------------------------------------------ chart

/** Round axis values around the data, e.g. 126 and 133 -> 126, 128, ... 134. */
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
  const values = rates.map((r) => r.ratePerGram);
  const ticks = niceTicks(Math.min(...values), Math.max(...values));
  const low = ticks[0];
  const height = ticks[ticks.length - 1] - low;
  const firstDay = dayNumber(rates[0].rateDate);
  const width = dayNumber(rates[rates.length - 1].rateDate) - firstDay;
  const yOf = (value) => 100 - ((value - low) / height) * 100;
  const points = rates.map((rate) => ({
    rate,
    x: ((dayNumber(rate.rateDate) - firstDay) / width) * 100,
    y: yOf(rate.ratePerGram)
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

/** 12726.4 -> "₹12,726", 164.5 -> "₹164.5"; paise only under ₹1,000. */
export function formatInr(value) {
  if (!Number.isFinite(value)) {
    return "—";
  }
  return `₹${new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: Math.abs(value) < 1000 ? 2 : 0
  }).format(value)}`;
}

const signOf = (value) => (value < 0 ? "−" : "+");

export function formatPercent(value) {
  return `${signOf(value)}${Number(Math.abs(value).toFixed(2))}%`;
}

/** 1 up, -1 down, 0 when unknown or too small to show as a percentage. */
export function direction(change) {
  return !change || Math.abs(change.percent) < 0.005
    ? 0
    : Math.sign(change.percent);
}

/** "▲ ₹120 (+0.95%)", "No change", or "—" without an earlier day. */
export function formatChange(change) {
  if (!change) {
    return "—";
  }
  const sign = direction(change);
  if (!sign) {
    return "No change";
  }
  return `${sign < 0 ? "▼" : "▲"} ${formatInr(Math.abs(change.amount))} (${formatPercent(change.percent)})`;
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
 * Typed text -> a number, ignoring ₹, commas and spaces ("₹12,726").
 * null when blank, NaN when it is not a number.
 */
export function parseNumber(text) {
  const clean = String(text ?? "").replace(/[₹,\s]/g, "");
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
