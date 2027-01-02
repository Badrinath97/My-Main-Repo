/**
 * The built-in catalogue of beings, theories and recorded accounts.
 *
 * Kept in code rather than in records: it is reference data, the same for
 * everyone, and needs no import step or storage after a deploy. To add a
 * being or an account, edit the file for its tradition. The user's own
 * sightings are records (Creature_Sighting__c).
 */
import { DATABASES } from "c/mysteryReports";
import { FOLKLORE } from "./folklore";
import { GREEK } from "./greek";
import { NORSE } from "./norse";
import { INDIAN } from "./indian";
import { CONSPIRACY } from "./conspiracy";
import { PROPHECY } from "./prophecy";
import { VISHNU_PURANA } from "./vishnuPurana";
import { GARUDA_PURANA } from "./garudaPurana";
import { BRAHMA_PURANA } from "./brahmaPurana";
import moreLand from "./moreLand";
import moreLand2 from "./moreLand2";
import moreLand3 from "./moreLand3";
import moreWaterSky from "./moreWaterSky";
import moreWaterSky2 from "./moreWaterSky2";
import moreWaterSky3 from "./moreWaterSky3";
import moreWaterSky4 from "./moreWaterSky4";
import moreWaterSky5 from "./moreWaterSky5";
import moreWaterSky6 from "./moreWaterSky6";
import moreWaterSky7 from "./moreWaterSky7";
import moreSpirits from "./moreSpirits";
import moreSpirits2 from "./moreSpirits2";
import moreSpirits3 from "./moreSpirits3";
import moreMyth from "./moreMyth";
import moreMyth2 from "./moreMyth2";
import newBeings from "./newBeings";
import newBeings2 from "./newBeings2";

export const ORIGINS = [
  { value: "folklore", label: "Creatures & spirits" },
  { value: "greek", label: "Greek" },
  { value: "norse", label: "Norse" },
  { value: "indian", label: "Indian" },
  { value: "conspiracy", label: "Conspiracy theories", isTheory: true },
  { value: "prophecy", label: "Predictions", isTheory: true }
];

/** Theories and predictions are not something a user can log a sighting of. */
export const isTheory = (being) =>
  ORIGINS.some((o) => o.value === being.origin && o.isTheory);

/**
 * How each account stands today. `hint` is shown in the key. `color` is for
 * the map and must match mysteryTrackerStyles.css.
 */
export const STATUSES = [
  {
    value: "unresolved",
    label: "Unresolved",
    hint: "Reported as real, and never settled",
    color: "#fbbf24"
  },
  {
    value: "reported",
    label: "Witness report",
    hint: "Sent in by the public to a sightings database, not checked one by one",
    color: "#22d3ee"
  },
  {
    value: "explained",
    label: "Explained",
    hint: "A natural or human cause is known or very likely",
    color: "#4ade80"
  },
  {
    value: "hoax",
    label: "Hoax",
    hint: "Faked, or almost certainly faked",
    color: "#f87171"
  },
  {
    value: "folklore",
    label: "Folklore",
    hint: "Traditional or historical belief, told as true",
    color: "#60a5fa"
  },
  {
    value: "myth",
    label: "Myth & scripture",
    hint: "From a sacred text, epic or myth",
    color: "#c084fc"
  },
  {
    value: "fiction",
    label: "Fiction",
    hint: "Made up as entertainment",
    color: "#f472b6"
  },
  {
    value: "proven",
    label: "On record",
    hint: "A documented event, shown by official records, courts or science",
    color: "#f4f4f5"
  },
  {
    value: "claim",
    label: "No evidence",
    hint: "Claimed as true, but nothing reliable supports it",
    color: "#fb923c"
  },
  {
    value: "matched",
    label: "Said to have happened",
    hint: "A prediction that believers or fans match to a real event, usually afterwards",
    color: "#a3e635"
  },
  {
    value: "awaited",
    label: "Yet to happen",
    hint: "A prediction that is still expected",
    color: "#818cf8"
  },
  {
    value: "missed",
    label: "Date passed",
    hint: "A prediction whose own date went by without it",
    color: "#a8a29e"
  },
  {
    value: "named",
    label: "Named in files",
    hint: "Has a documented link in files or reports. This is not proof of a crime",
    color: "#e9d5ff"
  }
];

// more-accounts
const MORE_FILES = [
  moreLand,
  moreLand2,
  moreLand3,
  moreWaterSky,
  moreWaterSky2,
  moreWaterSky3,
  moreWaterSky4,
  moreWaterSky5,
  moreWaterSky6,
  moreWaterSky7,
  moreSpirits,
  moreSpirits2,
  moreSpirits3,
  moreMyth,
  moreMyth2
];
const NEW_BEINGS = [...newBeings, ...newBeings2];
// end-more-accounts

const withOrigin = (list, origin) =>
  [...list, ...NEW_BEINGS.filter((b) => b.origin === origin)].map((b) => ({
    ...b,
    origin,
    /** Size of the being's public database, if it has one. */
    reports: DATABASES[b.id]?.total || 0,
    records: [...b.records, ...MORE_FILES.flatMap((file) => file[b.id] || [])]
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
  ...withOrigin(INDIAN, "indian"),
  ...withOrigin(CONSPIRACY, "conspiracy"),
  ...withOrigin(
    [...PROPHECY, VISHNU_PURANA, GARUDA_PURANA, BRAHMA_PURANA],
    "prophecy"
  )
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

/** Records of one being that contain every word. */
export function searchRecords(records, search) {
  const words = fold(search || "")
    .split(/\s+/)
    .filter(Boolean);
  return records.filter((rec) =>
    matches([rec.title, rec.place, rec.when, rec.text], words)
  );
}

/**
 * Beings that fit the filters, each with only its fitting records. When the
 * being itself matches the search, all of its records stay; otherwise only
 * the records that match. `reports` is 0 when the filters rule out the
 * being's database; its contents are not searched here.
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
      const withReports = whole && (!status || status === "reported");
      return { ...b, records, reports: withReports ? b.reports : 0 };
    })
    .filter((b) => b.records.length || b.reports);
}
