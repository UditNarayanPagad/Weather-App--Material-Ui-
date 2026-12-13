const countries = new Intl.DisplayNames(["en"], { type: "region" });
const unpack = ([name, admin1, code, latitude, longitude]) => ({
  name,
  admin1,
  country: countries.of(code),
  latitude,
  longitude,
});
const load = async (key) => {
  const response = await fetch(
    import.meta.env.BASE_URL + "places/" + key + ".json",
  );
  if (!response.ok) throw Error();
  return response.json();
};
export const normalize = (text) =>
  text
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .trim()
    .toLowerCase()
    .replace(/^malakanagiri/, "malkangiri");
export function matchesRegion(place, filters) {
  const regions = [place.admin1, place.country, place.country_code]
    .filter(Boolean)
    .map(normalize);
  return filters.every((part) => regions.some((r) => r.startsWith(part)));
}
let india;
export async function indianCities() {
  india ??= load("india")
    .then((rows) => rows.map(unpack))
    .catch((error) => {
      india = null;
      throw error;
    });
  return india;
}

export async function nearestPlace({ latitude, longitude }) {
  // Include adjacent tiles near boundaries. Limit matches to roughly 25 km.
  const scale = Math.cos((latitude * Math.PI) / 180);
  const columns = Math.min(10, 0.23 / scale);
  const keys = new Set();
  for (const lat of [latitude - 0.23, latitude + 0.23]) {
    for (const lon of [longitude - columns, longitude, longitude + columns]) {
      keys.add(
        Math.floor(lat / 10) +
          "_" +
          Math.floor((((lon + 540) % 360) - 180) / 10),
      );
    }
  }
  const tiles = await Promise.all(
    [...keys].map((k) => load(k).catch(() => [])),
  );
  let best = 25,
    match;
  for (const row of tiles.flat()) {
    const deltaLon = ((row[4] - longitude + 540) % 360) - 180;
    const distance = 111.2 * Math.hypot(row[3] - latitude, deltaLon * scale);
    if (distance < best) {
      best = distance;
      match = row;
    }
  }
  if (!match) return latitude.toFixed(2) + ", " + longitude.toFixed(2);
  const { name, admin1, country } = unpack(match);
  return (
    (best > 3 ? "Near " : "") +
    [name, admin1, country].filter(Boolean).join(", ")
  );
}
