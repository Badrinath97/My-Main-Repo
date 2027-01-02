/**
 * Builds the Mystery Tracker's static resources from public datasets.
 *   node scripts/mystery-data/build.js [cacheFolder]
 * Downloads each source once into the cache folder (default: a temp folder),
 * then writes compact files to force-app/main/MysteryTracker/staticresources.
 *
 * Every report file is tab separated, one report per line, oldest first:
 *   date (yyyymmdd or empty), place, latitude, longitude, then
 *   bigfoot  class, headline, BFRO report number
 *   ghosts   name of the place, start of the description
 *   ufo      shape, duration, 1 if NUFORC flagged a possible hoax
 */
const fs = require("fs");
const os = require("os");
const path = require("path");

const OUT = path.join(
  __dirname,
  "../../force-app/main/MysteryTracker/staticresources"
);
const CACHE =
  process.argv[2] || fs.mkdtempSync(path.join(os.tmpdir(), "mystery-"));
const TIDY =
  "https://raw.githubusercontent.com/rfordatascience/tidytuesday/main/data/";
const EARTH =
  "https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/";

async function source(file, url) {
  const target = path.join(CACHE, file);
  if (!fs.existsSync(target)) {
    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`${url}: ${response.status}`);
    }
    fs.writeFileSync(target, await response.text());
  }
  return fs.readFileSync(target, "utf8");
}

/** CSV with quoted fields and line breaks, as a list of objects. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let cell = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch !== '"') {
        cell += ch;
      } else if (text[i + 1] === '"') {
        cell += '"';
        i++;
      } else {
        quoted = false;
      }
    } else if (ch === '"') {
      quoted = true;
    } else if (ch === "," || ch === "\n") {
      row.push(cell.trim());
      cell = "";
      if (ch === "\n") {
        rows.push(row);
        row = [];
      }
    } else {
      cell += ch;
    }
  }
  const header = rows.shift();
  return rows.map((r) =>
    Object.fromEntries(header.map((h, i) => [h, r[i] === "NA" ? "" : r[i]]))
  );
}

const ENTITIES = { amp: "&", quot: '"', lt: "<", gt: ">", apos: "'" };
const clean = (text = "") =>
  text
    .replace(/&#(\d+);?/g, (m, code) => String.fromCharCode(code))
    .replace(/&(amp|quot|lt|gt|apos);/g, (m, name) => ENTITIES[name])
    .replace(/\s+/g, " ")
    .trim();

/** Cut at a word so the line stays readable. */
const shorten = (text, max) =>
  text.length <= max ? text : `${text.slice(0, max).replace(/\s+\S*$/, "")}...`;

const titleCase = (text) =>
  text
    .toLowerCase()
    .replace(
      /(^|[\s(/-])([a-z\u00e0-\u00ff])/g,
      (m, a, b) => a + b.toUpperCase()
    );

function coordinates(lat, lng) {
  const y = parseFloat(lat);
  const x = parseFloat(lng);
  const valid = y && x && Math.abs(y) <= 90 && Math.abs(x) <= 180;
  return valid ? [+y.toFixed(3), +x.toFixed(3)] : ["", ""];
}

function write(name, extension, contentType, content, description) {
  fs.mkdirSync(OUT, { recursive: true });
  fs.writeFileSync(path.join(OUT, `${name}.${extension}`), content);
  fs.writeFileSync(
    path.join(OUT, `${name}.resource-meta.xml`),
    `<?xml version="1.0" encoding="UTF-8" ?>
<StaticResource xmlns="http://soap.sforce.com/2006/04/metadata">
    <cacheControl>Public</cacheControl>
    <contentType>${contentType}</contentType>
    <description>${description}</description>
</StaticResource>
`
  );
  console.log(name, Math.round(Buffer.byteLength(content) / 1024), "KB");
}

const median = (numbers) =>
  numbers.sort((a, b) => a - b)[Math.floor(numbers.length / 2)];

/**
 * Some places were geocoded to a namesake elsewhere in the world. Clears any
 * position far from the middle of its own state; the report itself stays.
 * `regions` holds the US state of each row, or "" to leave the row alone.
 */
function clearMisplaced(name, rows, regions) {
  const states = new Map();
  rows.forEach((r, i) => {
    if (regions[i] && r[2] !== "") {
      if (!states.has(regions[i])) {
        states.set(regions[i], []);
      }
      states.get(regions[i]).push(r);
    }
  });
  let cleared = 0;
  states.forEach((list, state) => {
    const lat = median(list.map((r) => r[2]));
    const lng = median(list.map((r) => r[3]));
    // Alaska and Hawaii are spread out; no other state is this large.
    const wide = /^(AK|HI|Alaska|Hawaii)$/i.test(state);
    list.forEach((r) => {
      if (
        Math.abs(r[2] - lat) > (wide ? 14 : 7) ||
        Math.abs(r[3] - lng) > (wide ? 30 : 9)
      ) {
        r[2] = "";
        r[3] = "";
        cleared++;
      }
    });
  });
  console.log(name, cleared, "misplaced positions cleared");
}

function writeReports(name, rows, description, regions) {
  clearMisplaced(name, rows, regions);
  const lines = rows
    .sort((a, b) => String(a[0]).localeCompare(String(b[0])))
    .map((r) => r.join("\t").trimEnd());
  const mapped = rows.filter((r) => r[2] !== "").length;
  console.log(name, lines.length, "reports,", mapped, "with coordinates");
  write(name, "txt", "text/plain", lines.join("\n"), description);
}

async function bigfoot() {
  const rows = parseCsv(
    await source("bigfoot-main.csv", `${TIDY}2022/2022-09-13/bigfoot.csv`)
  );
  writeReports(
    "mysteryBigfoot",
    rows.map((r) => [
      r.date.replace(/-/g, ""),
      [r.county, r.state].filter(Boolean).join(", "),
      ...coordinates(r.latitude, r.longitude),
      r.classification.replace("Class ", ""),
      clean(r.title.replace(/^Report \d+:\s*/, "")),
      parseInt(r.number, 10)
    ]),
    "Bigfoot reports from the BFRO (bfro.net), compiled by Timothy Renner.",
    rows.map((r) => r.state)
  );
}

const WITHDRAWN =
  /^.{0,40}(has been removed|removal|false entry)|submission (has|was) (been )?removed/i;

async function ghosts() {
  const rows = parseCsv(
    await source(
      "haunted-main.csv",
      `${TIDY}2023/2023-10-10/haunted_places.csv`
    )
  );
  const places = rows
    // Entries that the index itself withdrew.
    .filter((r) => !WITHDRAWN.test(r.description))
    .map((r) => [
      "",
      [r.city, r.state].filter(Boolean).join(", "),
      ...coordinates(r.latitude, r.longitude),
      clean(r.location),
      shorten(clean(r.description), 150)
    ])
    .sort((a, b) => a[1].localeCompare(b[1]));
  writeReports(
    "mysteryHauntedPlaces",
    places,
    "US haunted places from the Shadowlands index, compiled by Timothy Renner.",
    places.map((r) => r[1].split(", ").pop())
  );
}

const COUNTRIES = {
  us: "USA",
  ca: "Canada",
  gb: "UK",
  au: "Australia",
  de: "Germany"
};

/** "penarth (uk/wales)" becomes "Penarth, UK, Wales". */
function ufoPlace(r) {
  const city = clean(r.city_area);
  const [, town, note] = city.match(/^([^(]*)\(([^)]*)\)?/) || [null, city, ""];
  const country = COUNTRIES[r.country] || "";
  // Some British rows carry a Canadian state code by mistake.
  const state = r.country === "gb" ? "" : r.state.toUpperCase();
  const parts = [titleCase(town.trim()), state];
  // The note is often the country itself; don't repeat it.
  const named = note
    .split("/")
    .map((n) =>
      titleCase(n.trim()).replace(/^(Uk|Usa)$/, (c) => c.toUpperCase())
    )
    .filter((n) => n && n !== country);
  return [...parts, ...named, country].filter(Boolean).join(", ");
}

async function ufos() {
  const rows = parseCsv(
    await source("ufo-main.csv", `${TIDY}2019/2019-06-25/ufo_sightings.csv`)
  );
  writeReports(
    "mysteryUfo",
    rows.map((r) => {
      const [month, day, year] = r.date_time.split(" ")[0].split("/");
      return [
        year + month.padStart(2, "0") + day.padStart(2, "0"),
        ufoPlace(r),
        ...coordinates(r.latitude, r.longitude).map((n) =>
          n === "" ? n : +n.toFixed(2)
        ),
        /^(other|unknown)?$/.test(r.ufo_shape) ? "" : r.ufo_shape,
        // Some durations are just a word such as "unknown".
        /\d/.test(r.described_encounter_length)
          ? shorten(clean(r.described_encounter_length), 24)
          : "",
        /hoax/i.test(r.description) ? 1 : ""
      ];
    }),
    "UFO reports from NUFORC (nuforc.org), cleaned by Sigmond Axel.",
    rows.map((r) => (r.country === "us" ? r.state : ""))
  );
}

/** Ramer-Douglas-Peucker: drops points that hardly change the line. */
function simplify(points, tolerance) {
  const keep = new Set([0, points.length - 1]);
  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop();
    const [ax, ay] = points[a];
    const dx = points[b][0] - ax;
    const dy = points[b][1] - ay;
    const length = Math.hypot(dx, dy);
    let far = 0;
    let index = -1;
    for (let i = a + 1; i < b; i++) {
      const px = points[i][0] - ax;
      const py = points[i][1] - ay;
      const d = length
        ? Math.abs(px * dy - py * dx) / length
        : Math.hypot(px, py);
      if (d > far) {
        far = d;
        index = i;
      }
    }
    if (far > tolerance) {
      keep.add(index);
      stack.push([a, index], [index, b]);
    }
  }
  return points.filter((p, i) => keep.has(i));
}

const flatten = (line) =>
  simplify(line, 0.03).flatMap(([x, y]) => [+x.toFixed(2), +y.toFixed(2)]);

async function outlines() {
  const countries = JSON.parse(
    await source("countries50.json", `${EARTH}ne_50m_admin_0_countries.geojson`)
  );
  const states = JSON.parse(
    await source(
      "states110.json",
      `${EARTH}ne_110m_admin_1_states_provinces_lines.geojson`
    )
  );
  const lines = (features, single) =>
    features.flatMap(({ geometry: g }) =>
      g.type === single ? [g.coordinates] : g.coordinates
    );
  write(
    "mysteryWorld",
    "json",
    "application/json",
    JSON.stringify({
      land: lines(countries.features, "Polygon")
        .flat()
        .map(flatten)
        .filter((r) => r.length >= 8),
      states: lines(states.features, "LineString").map(flatten)
    }),
    "Country and US state outlines from Natural Earth (public domain)."
  );
}

Promise.all([bigfoot(), ghosts(), ufos(), outlines()]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
