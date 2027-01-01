/**
 * The built-in catalogue of beings and recorded accounts.
 *
 * Kept in code rather than in records: it is reference data, the same for
 * everyone, and needs no import step or storage after a deploy. To add a
 * being or an account, edit the file for its tradition. The user's own
 * sightings are records (Creature_Sighting__c).
 */
import { FOLKLORE } from "./folklore";
import { GREEK } from "./greek";
import { NORSE } from "./norse";
import { INDIAN } from "./indian";

export const ORIGINS = [
  { value: "folklore", label: "Creatures & spirits" },
  { value: "greek", label: "Greek" },
  { value: "norse", label: "Norse" },
  { value: "indian", label: "Indian" }
];

/** How each account stands today. `hint` is shown in the key. */
export const STATUSES = [
  {
    value: "unresolved",
    label: "Unresolved",
    hint: "Reported as real, and never settled"
  },
  {
    value: "explained",
    label: "Explained",
    hint: "A natural or human cause is known or very likely"
  },
  { value: "hoax", label: "Hoax", hint: "Faked, or almost certainly faked" },
  {
    value: "folklore",
    label: "Folklore",
    hint: "Traditional or historical belief, told as true"
  },
  {
    value: "myth",
    label: "Myth & scripture",
    hint: "From a sacred text, epic or myth"
  },
  { value: "fiction", label: "Fiction", hint: "Made up as entertainment" }
];

const withOrigin = (list, origin) =>
  list.map((b) => ({
    ...b,
    origin,
    records: b.records
      .map((rec, i) => ({
        ...rec,
        key: `${b.id}-${i}`,
        beingId: b.id,
        beingName: b.name,
        emoji: b.emoji
      }))
      .sort((x, y) => x.year - y.year)
  }));

export const BEINGS = [
  ...withOrigin(FOLKLORE, "folklore"),
  ...withOrigin(GREEK, "greek"),
  ...withOrigin(NORSE, "norse"),
  ...withOrigin(INDIAN, "indian")
];

export const labelOf = (list, value) =>
  list.find((o) => o.value === value)?.label || "";

/** Lower case without accents, so "jormungandr" finds "Jörmungandr". */
const fold = (text) =>
  String(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase();

const matches = (parts, words) => {
  const text = fold(parts.join(" "));
  return words.every((w) => text.includes(w));
};

/**
 * Beings that fit the filters, each with only its fitting records. When the
 * being itself matches the search, all of its records stay; otherwise only
 * the records that match.
 */
export function filterBeings({ origin, status, search } = {}) {
  const words = fold(search || "")
    .split(/\s+/)
    .filter(Boolean);
  return BEINGS.filter((b) => !origin || b.origin === origin)
    .map((b) => {
      const whole = matches([b.name, b.aka], words);
      const records = b.records.filter(
        (rec) =>
          (!status || rec.status === status) &&
          (whole ||
            matches(
              [b.name, b.aka, rec.title, rec.place, rec.when, rec.text],
              words
            ))
      );
      return { ...b, records };
    })
    .filter((b) => b.records.length);
}
