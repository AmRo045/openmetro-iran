import { readFileSync, readdirSync, writeFileSync, mkdirSync } from "node:fs";
import { z } from "zod";
import { network, line, station, geometry, type Dataset, type Geometry } from "../src/model.ts";
import { compile } from "./compile.ts";
const base = "data/networks/tehran/";
const credit = "© OpenStreetMap contributors • https://www.openstreetmap.org/copyright • ODbL 1.0";
function read<T>(path: string, schema: z.ZodType<T>): T {
  try {
    return schema.parse(JSON.parse(readFileSync(base + path, "utf8")));
  } catch (e) {
    throw Error(path + " " + e);
  }
}
function rows<T extends { id: string }>(dir: string, schema: z.ZodType<T>) {
  return readdirSync(base + dir)
    .filter((f) => f.endsWith(".json"))
    .sort()
    .map((f) => {
      const x = read(dir + "/" + f, schema);
      if (f !== x.id + ".json") throw Error("Filename mismatch " + f);
      return x;
    });
}
export function load() {
  const shapes: Geometry = {};
  for (const file of readdirSync(base + "geometry")
    .filter((f) => f.endsWith(".json"))
    .sort()) {
    for (const [key, shape] of Object.entries(read("geometry/" + file, geometry))) {
      if (key in shapes) throw Error("Duplicate geometry " + key);
      shapes[key] = shape;
    }
  }
  return compile(read("network.json", network), rows("stations", station), rows("lines", line), shapes);
}
export function outputs(d: Dataset) {
  const stations = Object.values(d.stations);
  const csv = [
    ["id", "fa", "en", "latitude", "longitude", "status", "lines", "verification", "checked", "license"],
    ...stations.map((s) => [
      s.id,
      s.fa,
      s.en,
      s.lat,
      s.lon,
      s.status,
      d.members[s.id].join("|"),
      s.verification,
      s.checked,
      credit,
    ]),
  ]
    .map((r) =>
      r
        .map(
          (v) =>
            '"' +
            String(v)
              .replace(/^[\s=+@-]/, "'$&")
              .replaceAll('"', '""') +
            '"',
        )
        .join(","),
    )
    .join("\r\n");
  const features = [
    ...stations.map((s) => ({
      type: "Feature",
      properties: { ...s, lines: d.members[s.id] },
      geometry: { type: "Point", coordinates: [s.lon, s.lat] },
    })),
    ...Object.values(d.lines).flatMap((l) =>
      l.services.flatMap((r) =>
        r.stations.slice(1).map((id, j) => {
          const from = r.stations[j],
            key = from + "_" + id;
          return {
            type: "Feature",
            properties: {
              from,
              to: id,
              line: l.id,
              service: r.id,
              status: l.status === "open" ? r.status : l.status,
              track: !!d.geometry[key],
            },
            geometry: {
              type: "LineString",
              coordinates:
                d.geometry[key] ?? [from, id].map((k) => [d.stations[k].lon, d.stations[k].lat]),
            },
          };
        }),
      ),
    ),
  ];
  return {
    "metro.json": JSON.stringify({ ...d, credit }),
    "stations.csv": "\uFEFF" + csv,
    "metro.geojson": JSON.stringify({ type: "FeatureCollection", credit, features }),
  };
}
if (import.meta.main) {
  const { d, warnings } = load();
  for (const w of warnings) console.warn("Review:", w);
  console.log(d.stats);
  for (const [key, s] of Object.entries({ network, line, station, geometry })) {
    const file = "data/schemas/" + key + ".json",
      schema = JSON.stringify(z.toJSONSchema(s), null, 2) + "\n";
    if (process.argv.includes("--schema")) writeFileSync(file, schema);
    else if (readFileSync(file, "utf8") !== schema) throw Error("Run npm run schema for " + key);
  }
  if (!process.argv.includes("--check")) {
    mkdirSync("public/data", { recursive: true });
    for (const [file, data] of Object.entries(outputs(d))) writeFileSync("public/data/" + file, data);
  }
}
