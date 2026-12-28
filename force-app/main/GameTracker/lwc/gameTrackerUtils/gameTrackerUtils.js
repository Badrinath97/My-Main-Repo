/**
 * Helpers for the Game Tracker. Pure functions, no LWC imports, so they are
 * unit tested in isolation (see __tests__).
 */

/** The earliest release year accepted (the same as in GameService). */
export const FIRST_YEAR = 1950;

/**
 * One colour per platform. The platform is always written next to it, so
 * colour is never the only way to tell platforms apart. A platform added in
 * Setup gets FALLBACK until it is listed here.
 */
const PLATFORM_COLOURS = {
  "Epic Games": "#38bdf8",
  "Amazon Luna": "#8b5cf6",
  "GOG Games": "#d946ef",
  "Microsoft Games": "#22a565",
  "Legacy Games": "#f59e0b"
};
const FALLBACK = "#a1a1aa";

/** A number, or null when there is no value. */
export function toAmount(value) {
  if (value === null || value === undefined || value === "") {
    return null;
  }
  const n = Number(value);
  return Number.isFinite(n) ? n : null;
}

/** Typed text -> number: "₹1,999" is 1999, blank is null, anything else NaN. */
export function parseMoney(text) {
  const cleaned = String(text ?? "").replace(/[,\s₹]/g, "");
  if (!cleaned) {
    return null;
  }
  return /^-?(\d+\.?\d*|\.\d+)$/.test(cleaned) ? Number(cleaned) : NaN;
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

/** True for a link we can show as an image: https (Lightning blocks http), no spaces. */
export function isImageUrl(value) {
  return /^https:\/\/[^\s/?#]+\.\S+$/i.test((value || "").trim());
}

/** "1 game" / "3 games" */
export function plural(count, word) {
  return `${count} ${word}${count === 1 ? "" : "s"}`;
}

/** "75% off" for a price against the actual cost, or "" when unknown or no saving. */
export function discountLabel(price, actualCost) {
  const p = toAmount(price);
  const full = toAmount(actualCost);
  if (p === null || !(full > 0)) {
    return "";
  }
  const percent = Math.round((1 - p / full) * 100);
  return percent > 0 ? `${percent}% off` : "";
}

/**
 * CSS custom properties for a platform's colour on the dark theme: --tone,
 * --tone-rgb (for translucent glows) and --tone-text (lifted towards white
 * so it stays readable on black).
 */
export function toneStyle(platform) {
  const hex = PLATFORM_COLOURS[platform] || FALLBACK;
  const n = parseInt(hex.slice(1), 16);
  const rgb = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  const lifted = rgb.map((c) => Math.round(c + (255 - c) * 0.45));
  return `--tone:${hex};--tone-rgb:${rgb.join(", ")};--tone-text:rgb(${lifted.join(", ")})`;
}

/** Games per platform, most first, then by name: [{ value, count }]. */
export function countByPlatform(games = []) {
  const counts = new Map();
  for (const g of games) {
    counts.set(g.platform, (counts.get(g.platform) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

/**
 * Totals for the stat tiles. The money totals cover only games claimed for
 * free, and each only the games that have that price entered; `free...Count`
 * says how many that is.
 */
export function summarise(games = []) {
  const free = games.filter((g) => g.claimedFree);
  const priced = (key) => free.filter((g) => toAmount(g[key]) !== null);
  const total = (key) =>
    priced(key).reduce((sum, g) => sum + toAmount(g[key]), 0);
  return {
    total: games.length,
    free: free.length,
    saved: total("actualCost"),
    savedCount: priced("actualCost").length,
    lowest: total("lowestSalePrice"),
    lowestCount: priced("lowestSalePrice").length
  };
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
