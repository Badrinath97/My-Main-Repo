/**
 * Small builders that keep the catalogue files readable.
 *
 * year   number used for sorting; negative = BCE
 * when   the date as shown
 * place  [name] or [name, latitude, longitude] (approximate; enables the map)
 * status one of STATUSES in mysteryCatalog.js
 * source where the account comes from
 * url    optional link to that source
 */
export const record = (
  year,
  when,
  place,
  status,
  title,
  text,
  source,
  url
) => ({
  year,
  when,
  place: place[0],
  lat: place[1],
  lng: place[2],
  status,
  title,
  text,
  source,
  url
});

export const being = (id, name, emoji, look, about, records, aka = "") => ({
  id,
  name,
  emoji,
  look,
  about,
  records,
  aka
});

/** Year of predictions that have no date. Sorts them last. */
export const UNDATED = 9999;

/** record() for several accounts from one source. */
export const from =
  (source, url) =>
  (...fields) =>
    record(...fields, source, url);

/** from() for a Wikipedia article, by the last part of its address. */
export const wiki = (page) =>
  from(
    `Wikipedia, ${decodeURIComponent(page).replace(/_/g, " ")}`,
    `https://en.wikipedia.org/wiki/${page}`
  );

/** Records that share everything but their title and text. */
export const passages = (make, year, when, place, status, ...lines) =>
  lines.map(([title, text]) => make(year, when, place, status, title, text));
