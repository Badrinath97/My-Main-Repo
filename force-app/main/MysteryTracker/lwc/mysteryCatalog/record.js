/**
 * Small builders that keep the catalogue files readable.
 *
 * year   number used for sorting; negative = BCE
 * when   the date as shown
 * place  [name] or [name, latitude, longitude] (approximate; enables the map)
 * status one of STATUSES in mysteryCatalog.js
 * source where the account comes from
 */
export const record = (year, when, place, status, title, text, source) => ({
  year,
  when,
  place: place[0],
  lat: place[1],
  lng: place[2],
  status,
  title,
  text,
  source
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
