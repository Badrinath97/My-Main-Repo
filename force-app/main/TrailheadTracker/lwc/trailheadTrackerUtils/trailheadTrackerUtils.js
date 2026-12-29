/**
 * Helpers for the Trailhead Tracker. Pure functions, no LWC imports, so they
 * are unit tested in isolation (see __tests__).
 */

/** Trailhead's badge types. A new one is shown as is, in FALLBACK. */
const TYPES = {
  MODULE: { label: "Module", rgb: "56, 189, 248" },
  PROJECT: { label: "Project", rgb: "52, 211, 153" },
  SUPERBADGE: { label: "Superbadge", rgb: "251, 191, 36" },
  EVENT: { label: "Event", rgb: "244, 114, 182" }
};
/** Colours of the certification categories, close to Trailhead's icons. */
const PRODUCTS = {
  Agentforce: "59, 130, 246",
  "Data 360": "129, 115, 240",
  Platform: "148, 163, 255",
  Service: "244, 114, 152"
};
const FALLBACK = "161, 161, 170";

export function typeLabel(type) {
  const text = type || "Other";
  return (
    TYPES[type]?.label ||
    text.charAt(0).toUpperCase() + text.slice(1).toLowerCase()
  );
}

/** CSS custom properties for the colour of a badge type or product. */
export function toneStyle(value) {
  const rgb = TYPES[value]?.rgb || PRODUCTS[value] || FALLBACK;
  return `--tone-rgb:${rgb};--tone-text:rgb(${rgb})`;
}

/** 74575 -> "74,575"; no value is 0. */
export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(value || 0);
}

/** How far value is towards target, as a whole percentage from 0 to 100. */
export function percentOf(value, target) {
  if (!(target > 0)) {
    return 0;
  }
  return Math.min(100, Math.max(0, Math.floor(((value || 0) / target) * 100)));
}

/** How many items have each value of `key`, most first: [{ value, count }]. */
export function countBy(items, key) {
  const counts = new Map();
  for (const item of items) {
    counts.set(item[key], (counts.get(item[key]) || 0) + 1);
  }
  return [...counts.entries()]
    .map(([value, count]) => ({ value, count }))
    .sort((a, b) => b.count - a.count || a.value.localeCompare(b.value));
}

/** A sorted copy, by a "yyyy-mm-dd" field. Items without a date come last. */
export function sortByDate(items, key, newestFirst) {
  return [...items].sort((a, b) => {
    if (!a[key] || !b[key]) {
      return Number(!a[key]) - Number(!b[key]);
    }
    const order = a[key].localeCompare(b[key]);
    return newestFirst ? -order : order;
  });
}

/** True when there was no successful sync in the last `minutes`. */
export function isStale(lastSynced, minutes, now = Date.now()) {
  const time = lastSynced ? new Date(lastSynced).getTime() : NaN;
  return !(now - time < minutes * 60000);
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
