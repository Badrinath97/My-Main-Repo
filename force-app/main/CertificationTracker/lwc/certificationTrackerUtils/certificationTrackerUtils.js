/**
 * Helpers for the Certification Tracker. Pure functions, no LWC imports, so
 * they are unit tested in isolation (see __tests__).
 *
 * Dates are { year, month (1-12), day } parts compared through Date.UTC: the
 * day a certification was earned is a calendar day, not an instant, so time
 * zones must not move it.
 */

export const FREE = "Free";
export const PAID = "Paid";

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

/**
 * One colour per well-known platform, so a platform keeps its colour on every
 * card. Unknown platforms get one from FALLBACK, picked from the name. The
 * platform is always written next to the colour, so colour is never the only
 * way to tell platforms apart.
 */
const PLATFORM_COLOURS = {
  Salesforce: "#0176d3",
  MuleSoft: "#00a0df",
  Tableau: "#e8762c",
  Slack: "#611f69",
  AWS: "#ff9900",
  Microsoft: "#0078d4",
  "Google Cloud": "#34a853",
  Oracle: "#c74634",
  SAP: "#0a6ed1",
  ServiceNow: "#62d84e",
  Databricks: "#ff3621",
  Snowflake: "#29b5e8",
  "Claude Anthropic": "#c15f3c"
};
const FALLBACK = ["#0d9488", "#7c3aed", "#db2777", "#4f46e5", "#ca8a04"];

/** Level -> rank (1 = entry level), so higher levels show more stars. */
const LEVEL_RANK = {
  Foundational: 1,
  Associate: 2,
  Intermediate: 3,
  Professional: 4,
  Advanced: 5,
  Expert: 6,
  Specialty: 5
};

/** Dots in the level meter: the highest rank above. */
export const MAX_LEVEL = 6;

// ------------------------------------------------------------------ dates

/** Days in a month (month 1-12), leap years included. */
export function daysInMonth(year, month) {
  return new Date(Date.UTC(year, month, 0)).getUTCDate();
}

/** True when the parts name a real calendar day (not 31 April, not 29 Feb 2023). */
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

/** "2025-03-14" (as Apex serialises a Date) -> { year, month, day }, or null. */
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

/** -1 / 0 / 1 like a comparator. */
export function compareDates(a, b) {
  return Math.sign(toUtc(a) - toUtc(b));
}

/** Whole days from a to b (negative when b is earlier). */
export function daysBetween(a, b) {
  return Math.round((toUtc(b) - toUtc(a)) / MS_PER_DAY);
}

/** "14 Mar 2025" */
export function formatDate({ year, month, day }) {
  return `${day} ${MONTHS[month - 1].slice(0, 3)} ${year}`;
}

/** "1 year" / "3 years" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/**
 * How long ago a certification was earned, in words:
 * "Today", "Yesterday", "12 days ago", "3 months ago", "1 year 9 months ago".
 * Months are completed calendar months (14 Mar -> 13 Apr is still 0 months).
 */
export function timeAgo(earned, today) {
  const days = daysBetween(earned, today);
  if (days <= 0) {
    return "Today";
  }
  if (days === 1) {
    return "Yesterday";
  }
  let months = (today.year - earned.year) * 12 + (today.month - earned.month);
  if (today.day < Math.min(earned.day, daysInMonth(today.year, today.month))) {
    months -= 1;
  }
  if (months < 1) {
    return `${plural(days, "day")} ago`;
  }
  const years = Math.floor(months / 12);
  const rest = months % 12;
  if (years === 0) {
    return `${plural(rest, "month")} ago`;
  }
  return rest === 0
    ? `${plural(years, "year")} ago`
    : `${plural(years, "year")} ${plural(rest, "month")} ago`;
}

/**
 * How far away a To-do certification's target date is, in words:
 * "Today", "Tomorrow", "in 5 days", "in 3 weeks", "in 4 months",
 * "1 day overdue", "2 weeks overdue".
 */
export function timeUntil(target, today) {
  const days = daysBetween(today, target);
  if (days === 0) {
    return "Today";
  }
  if (days === 1) {
    return "Tomorrow";
  }
  const span = (n) => {
    if (n < 14) {
      return plural(n, "day");
    }
    if (n < 60) {
      return plural(Math.round(n / 7), "week");
    }
    return plural(Math.round(n / 30.44), "month");
  };
  return days > 0 ? `in ${span(days)}` : `${span(-days)} overdue`;
}

// ------------------------------------------------------------------ money

/** A number or null; blank / invalid input is null. */
export function toAmount(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

function grouped(value, locale, maxDigits) {
  return new Intl.NumberFormat(locale, {
    minimumFractionDigits: 0,
    maximumFractionDigits: maxDigits
  }).format(value);
}

/** 1234.5 -> "$1,234.5" -> shown as "$1,234.50" when it has cents. */
export function formatUsd(value) {
  const n = toAmount(value) ?? 0;
  const cents = Math.round(n * 100) % 100 !== 0;
  return (
    "$" +
    new Intl.NumberFormat("en-US", {
      minimumFractionDigits: cents ? 2 : 0,
      maximumFractionDigits: 2
    }).format(n)
  );
}

/** 117150.5 -> "₹1,17,150.50" (Indian digit grouping). */
export function formatInr(value) {
  const n = toAmount(value) ?? 0;
  const paise = Math.round(n * 100) % 100 !== 0;
  return (
    "₹" +
    new Intl.NumberFormat("en-IN", {
      minimumFractionDigits: paise ? 2 : 0,
      maximumFractionDigits: 2
    }).format(n)
  );
}

/** Rupees paid per dollar, or null when it cannot be worked out. */
export function rupeesPerDollar(usd, inr) {
  const u = toAmount(usd);
  const r = toAmount(inr);
  return u > 0 && r > 0 ? r / u : null;
}

/** "₹85.75 per $1" */
export function rateLabel(usd, inr) {
  const rate = rupeesPerDollar(usd, inr);
  return rate === null ? "" : `₹${grouped(rate, "en-IN", 2)} per $1`;
}

// --------------------------------------------------------------- display

export function platformColour(platform = "") {
  if (PLATFORM_COLOURS[platform]) {
    return PLATFORM_COLOURS[platform];
  }
  let hash = 0;
  for (const ch of platform) {
    hash = (hash * 31 + ch.charCodeAt(0)) % 2147483647;
  }
  return FALLBACK[hash % FALLBACK.length];
}

/** "#0176d3" -> [1, 118, 211]. */
export function hexToRgb(hex = "") {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim());
  if (!m) {
    return [161, 161, 170]; // neutral grey
  }
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * CSS custom properties for a platform's colour on the dark theme:
 * --tone (the brand colour), --tone-rgb (for translucent glows) and
 * --tone-text (lifted towards white so it stays readable on black).
 */
export function toneStyle(platform) {
  const rgb = hexToRgb(platformColour(platform));
  const lifted = rgb.map((c) => Math.round(c + (255 - c) * 0.45));
  return [
    `--tone:${platformColour(platform)}`,
    `--tone-rgb:${rgb.join(", ")}`,
    `--tone-text:rgb(${lifted.join(", ")})`
  ].join(";");
}

/** 1-MAX_LEVEL; unknown levels count as 1. */
export function levelRank(level) {
  return LEVEL_RANK[level] || 1;
}

/** Up to two initials, for the platform badge: "Google Cloud" -> "GC". */
export function initials(text = "") {
  const words = text.split(/[\s.]+/).filter(Boolean);
  if (words.length === 1) {
    return words[0].slice(0, 2).toUpperCase();
  }
  return words
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join("");
}

// --------------------------------------------------------------- summary

/** True for a certification on the To-do list (not taken yet). */
export function isPlanned(cert = {}) {
  return cert.planned === true;
}

/** True for a paid certification someone paid you back for. */
export function isReimbursed(cert = {}) {
  return cert.costType === PAID && cert.reimbursed === true;
}

/**
 * What a certification really cost you: { usd, inr }. Free or reimbursed is
 * 0 / 0; otherwise the amounts entered. The entered amounts themselves are
 * never changed - a reimbursed certification still shows its price.
 */
export function outOfPocket(cert = {}) {
  if (cert.costType !== PAID || isReimbursed(cert) || isPlanned(cert)) {
    return { usd: 0, inr: 0 };
  }
  return {
    usd: toAmount(cert.costUsd) || 0,
    inr: toAmount(cert.costInr) || 0
  };
}

/**
 * Totals for the stat tiles: how many, how many free / paid / reimbursed,
 * earned this calendar year, distinct platforms, and money spent in each
 * currency. usd / inr are out of pocket (reimbursed counts as zero);
 * reimbursedUsd / reimbursedInr are what was paid back.
 */
export function summarise(all = [], today = todayParts()) {
  // Totals are about what you have earned: the To-do list is left out.
  const certs = all.filter((c) => !isPlanned(c));
  const paid = certs.filter((c) => c.costType === PAID);
  const reimbursed = paid.filter(isReimbursed);
  const total = (list, key) =>
    list.reduce((sum, c) => sum + (toAmount(c[key]) || 0), 0);
  return {
    total: certs.length,
    free: certs.length - paid.length,
    paid: paid.length,
    reimbursed: reimbursed.length,
    thisYear: certs.filter((c) => parseIsoDate(c.earnedOn)?.year === today.year)
      .length,
    platforms: new Set(certs.map((c) => c.platform).filter(Boolean)).size,
    usd: paid.reduce((sum, c) => sum + outOfPocket(c).usd, 0),
    inr: paid.reduce((sum, c) => sum + outOfPocket(c).inr, 0),
    reimbursedUsd: total(reimbursed, "costUsd"),
    reimbursedInr: total(reimbursed, "costInr"),
    // What free certifications would have cost at their regular price.
    savedUsd: certs
      .filter((c) => c.costType !== PAID)
      .reduce((sum, c) => sum + (toAmount(c.regularPriceUsd) || 0), 0)
  };
}

/**
 * Count per value of `key`, most common first, then by name:
 * [{ value: 'Salesforce', count: 5 }, ...].
 */
export function countBy(certs = [], key) {
  const counts = new Map();
  for (const c of certs) {
    if (c[key]) {
      counts.set(c[key], (counts.get(c[key]) || 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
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

/**
 * True when the text looks like a link we can show as an image: https only
 * (Lightning blocks http images on an https page), no spaces, has a host.
 */
export function isImageUrl(value) {
  const url = (value || "").trim();
  return /^https:\/\/[^\s/?#]+\.[^\s]+$/i.test(url) && url.length <= 255;
}

/**
 * Value for a boolean HTML attribute such as <option selected>: true, or
 * null to leave it out. LWC writes false as the text "false", which the
 * browser still reads as present (and would select that option).
 */
export function boolAttr(on) {
  return on ? true : null;
}

/**
 * The one cost word a card shows - the amounts are in the details window:
 * { label: "Free" | "Paid" | "Reimbursed", className } for a pill.
 */
export function costBadge(cert = {}) {
  if (cert.costType !== PAID) {
    return { label: FREE, className: "price price_free" };
  }
  if (isReimbursed(cert)) {
    return { label: "Reimbursed", className: "price price_reimbursed" };
  }
  return { label: PAID, className: "price price_paid" };
}

// ------------------------------------------------------------ exam score

/** The platform whose exams have a section-level score report. */
export const SCORED_PLATFORM = "Salesforce";

/**
 * Salesforce exam outlines: the sections on each score report, in order,
 * and the time the exam allows. `match` is tested against the lower-case
 * certification name; the first outline that matches wins, so the more
 * specific names (Developer II) come first.
 */
export const EXAM_OUTLINES = [
  {
    exam: "Platform Developer II",
    match: /platform developer (ii|2)\b/,
    minutes: 120,
    sections: [
      "Advanced Developer Fundamentals",
      "Process Automation, Logic, and Integration",
      "User Interface",
      "Testing, Debugging, and Deployment",
      "Performance"
    ]
  },
  {
    exam: "Platform Developer",
    match: /platform developer( (i|1))?$/,
    minutes: 105,
    sections: [
      "Developer Fundamentals",
      "Process Automation and Logic",
      "User Interface",
      "Testing, Debugging, and Deployment"
    ]
  },
  {
    exam: "Platform Administrator",
    match: /(platform )?administrator$/,
    minutes: 105,
    sections: [
      "Configuration and Setup",
      "Object Manager and Lightning App Builder",
      "Sales and Marketing Applications",
      "Service and Support Applications",
      "Productivity and Collaboration",
      "Data and Analytics Management",
      "Workflow/Process Automation"
    ]
  },
  {
    exam: "Data 360 Consultant",
    match: /data (360|cloud) consultant/,
    minutes: 105,
    sections: [
      "Solution Overview",
      "Data Cloud Setup and Administration",
      "Data Ingestion and Modeling",
      "Identity Resolution",
      "Segmentation and Insights",
      "Act on Data"
    ]
  },
  {
    exam: "Agentforce Specialist",
    match: /agentforce specialist/,
    minutes: 105,
    sections: [
      "AI Agents",
      "Prompt Engineering",
      "Data Cloud for Agentforce",
      "Deployment Lifecycle",
      "Multi-Agent Interoperability"
    ]
  },
  {
    exam: "Agentforce Service Consultant",
    match: /service (cloud )?consultant/,
    minutes: 105,
    sections: [
      "Industry Knowledge",
      "Implementation Strategies",
      "Service Cloud Solution Design",
      "Knowledge Management",
      "Intake and Interaction Channels",
      "Case Management",
      "Contact Center Analytics",
      "Integrations"
    ]
  }
];

/** True for a platform whose exams report a score per section. */
export function hasExamScore(platform) {
  return platform === SCORED_PLATFORM;
}

/** The known outline for a Salesforce certification's name, or null. */
export function examOutline(name = "", platform = SCORED_PLATFORM) {
  if (!hasExamScore(platform)) {
    return null;
  }
  const key = String(name || "")
    .toLowerCase()
    .replace(/\s+/g, " ")
    .trim();
  return (key && EXAM_OUTLINES.find((o) => o.match.test(key))) || null;
}

/** Average of the section scores, to one decimal (85.5), or null. */
export function averageScore(sections = []) {
  const scores = (sections || [])
    .map((s) => toAmount(s && s.score))
    .filter((n) => n !== null);
  if (!scores.length) {
    return null;
  }
  const mean = scores.reduce((sum, n) => sum + n, 0) / scores.length;
  return Math.round(mean * 10) / 10;
}

/** 85.5 -> "85.5%", 91 -> "91%"; null -> "". */
export function formatScore(value) {
  const n = toAmount(value);
  if (n === null) {
    return "";
  }
  return `${Math.round(n * 10) / 10}%`;
}

/** 1385 -> "23 min 5 s", 600 -> "10 min", 45 -> "45 s"; null -> "". */
export function formatDuration(seconds) {
  const total = toAmount(seconds);
  if (total === null || total < 0) {
    return "";
  }
  const min = Math.floor(total / 60);
  const sec = Math.round(total % 60);
  if (min === 0) {
    return `${sec} s`;
  }
  return sec === 0 ? `${min} min` : `${min} min ${sec} s`;
}
