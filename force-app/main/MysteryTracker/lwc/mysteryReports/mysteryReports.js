/**
 * The large public databases of witness reports, one per being. They are
 * static resources (built by scripts/mystery-data/build.js) and are only
 * downloaded when a being or the map needs them, once per page.
 *
 * These are reports as sent in by the public. Nobody has verified them one
 * by one, so they all carry the "reported" verdict.
 */
import BIGFOOT from "@salesforce/resourceUrl/mysteryBigfoot";
import HAUNTED from "@salesforce/resourceUrl/mysteryHauntedPlaces";
import UFO from "@salesforce/resourceUrl/mysteryUfo";

const MONTHS = [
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

const BFRO_CLASSES = {
  A: "Class A: a clear sighting.",
  B: "Class B: heard, or seen without a clear view.",
  C: "Class C: second-hand or hard to trace."
};

/** total is shown before the file is loaded; a unit test keeps it true. */
export const DATABASES = {
  bigfoot: {
    resource: BIGFOOT,
    total: 5021,
    source: "Bigfoot Field Researchers Organization (BFRO)",
    url: "https://www.bfro.net/GDB/",
    scope: "USA and Canada, up to November 2021",
    describe: ([kind, headline, number]) => ({
      title: headline || "Bigfoot report",
      text: BFRO_CLASSES[kind] || "",
      url: `https://www.bfro.net/GDB/show_report.asp?id=${number}`
    })
  },
  ghosts: {
    resource: HAUNTED,
    total: 10955,
    source: "The Shadowlands Haunted Places Index",
    url: "https://www.theshadowlands.net/places/",
    scope: "USA, undated",
    describe: ([name, text]) => ({ title: name, text: text || "" })
  },
  aliens: {
    resource: UFO,
    total: 80332,
    source: "National UFO Reporting Center (NUFORC)",
    url: "https://nuforc.org/",
    scope: "worldwide but mostly USA, 1906 to May 2014",
    describe: ([shape, duration, hoax]) => ({
      title: shape
        ? `${shape[0].toUpperCase()}${shape.slice(1)} in the sky`
        : "Unidentified object",
      text: [
        duration && `Lasted ${duration}.`,
        hoax && "NUFORC marked this as a possible hoax."
      ]
        .filter(Boolean)
        .join(" ")
    })
  }
};

const cache = {};

/**
 * The raw lines of a being's database, oldest first ([] if it has none).
 * Lines stay as text until shown: turning 80,000 into objects up front
 * would cost memory for rows nobody looks at.
 */
export function loadReports(beingId) {
  const database = DATABASES[beingId];
  if (!database) {
    return Promise.resolve([]);
  }
  if (!cache[beingId]) {
    cache[beingId] = fetch(database.resource)
      .then((response) => {
        if (!response.ok) {
          throw new Error(`Could not load reports (${response.status}).`);
        }
        return response.text();
      })
      .then((text) => text.split(/\r?\n/).filter(Boolean))
      .catch((e) => {
        // Let the next attempt try again.
        delete cache[beingId];
        throw e;
      });
  }
  return cache[beingId];
}

/** "19741020" as "20 October 1974". */
function formatDate(date) {
  if (!date) {
    return "";
  }
  const month = MONTHS[Number(date.slice(4, 6)) - 1];
  return `${Number(date.slice(6, 8))} ${month} ${date.slice(0, 4)}`;
}

/** [latitude, longitude], or null when the report has none. */
export function positionOf(line) {
  const [, , lat, lng] = line.split("\t", 4);
  return lat ? [Number(lat), Number(lng)] : null;
}

/** One line as an account ready to show. */
export function toAccount(beingId, line, key) {
  const [date, place, , , ...rest] = line.split("\t");
  return {
    key,
    beingId,
    when: formatDate(date) || "Date not given",
    place,
    status: "reported",
    ...DATABASES[beingId].describe(rest)
  };
}

/** Lines that contain every word. Dates match by year ("1974"). */
export function searchReports(lines, search) {
  const words = (search || "").toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) {
    return lines;
  }
  return lines.filter((line) => {
    const cells = line.toLowerCase().split("\t");
    const text = [cells[0].slice(0, 4), cells[1], ...cells.slice(4)].join(" ");
    return words.every((w) => text.includes(w));
  });
}
