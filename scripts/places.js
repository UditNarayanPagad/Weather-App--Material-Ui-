// GeoNames via cities.json (CC BY 4.0). Keep GPS lookups local and load only nearby tiles.
import { readFileSync, mkdirSync, writeFileSync } from "node:fs";
const read = (name) =>
  JSON.parse(
    readFileSync("node_modules/cities.json/" + name + ".json", "utf8"),
  );
const regions = new Map(read("admin1").map((r) => [r.code, r.name]));
const files = { india: [] };
for (const city of read("cities")) {
  const { country, admin1 } = city;
  const lat = Number(city.lat),
    lon = Number(city.lng);
  const region = regions.get(country + "." + admin1);
  const name =
    region === "Odisha" && city.name === "Malakanagiri"
      ? "Malkangiri"
      : city.name;
  const row = [name, region, country, lat, lon];
  if (country === "IN") files.india.push(row);
  const tile = Math.floor(lat / 10) + "_" + Math.floor(lon / 10);
  (files[tile] ??= []).push(row);
}
mkdirSync("public/places", { recursive: true });
for (const [name, rows] of Object.entries(files)) {
  writeFileSync("public/places/" + name + ".json", JSON.stringify(rows));
}
