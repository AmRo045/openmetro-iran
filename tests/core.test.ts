import { describe, it, expect } from "vitest";
import { load, outputs } from "../scripts/data.ts";
import { compile } from "../scripts/compile.ts";
import {
  distance,
  project,
  unproject,
  normalize,
  search,
  encode,
  decode,
  route,
  legs,
} from "../src/core.ts";
import { proposal, station, line } from "../src/model.ts";
const { d } = load();
function validate(mutator: (data: typeof d) => void) {
  const clone = structuredClone(d);
  mutator(clone);
  return compile(
    clone.network,
    Object.values(clone.stations),
    Object.values(clone.lines),
    clone.geometry,
  );
}
describe("geography and search", () => {
  it("round trips a suburban point", () => {
    const s = d.stations.hashtgerd,
      { x, y } = project(s),
      p = unproject(x, y);
    expect(p.lat).toBeCloseTo(s.lat, 8);
    expect(p.lon).toBeCloseTo(s.lon, 8);
    expect(distance(s, p)).toBeLessThan(0.001);
  });
  it("keeps north up with equal local scale", () => {
    const s = d.stations.tajrish,
      a = project(s),
      north = project({ ...s, lat: s.lat + 0.001 }),
      east = project({ ...s, lon: s.lon + 0.001 / Math.cos((s.lat * Math.PI) / 180) });
    expect(north.y).toBeLessThan(a.y);
    expect(east.x - a.x).toBeCloseTo(a.y - north.y, 9);
  });
  it("normalizes Arabic letters, joins and digits", () => {
    expect(normalize("كـرِيـم‌۱۲٣")).toBe("کریم123");
  });
  it.each([
    ["تجريش", "tajrish"],
    ["TaJR", "tajrish"],
    ["مهرآباد ۱ و ۲", "mehrabad-12"],
    ["هشتگرد", "hashtgerd"],
    ["Gheitariyeh", "gheytariyeh"],
    ["IKA", "ika"],
    ["ولي‌عصر", "vali-asr"],
  ])("%s → %s", (q, id) => expect(search(d, q)[0].id).toBe(id));
  it("indexes both services of Line 4", () => expect(search(d, "خط ۴")).toHaveLength(22));
});
describe("build and graph safety", () => {
  it("is deterministic with a point feature per complex and one feature per segment", () => {
    const a = outputs(d);
    expect(a).toEqual(outputs(load().d));
    expect(JSON.parse(a["metro.geojson"]).features.length).toBe(d.stats.stations + d.stats.segments);
    expect(a["stations.csv"].split("\n")).toHaveLength(d.stats.stations + 1);
  });
  it("rejects invalid ISO dates and colors", () => {
    expect(station.safeParse({ ...d.stations.ika, opened: "2024-02-31" }).success).toBe(false);
    expect(line.safeParse({ ...d.lines[1], color: "chartreuse" }).success).toBe(false);
  });
  it.each([
    "missing source",
    "bad bounds",
    "wrong branch",
    "unknown id",
    "repeated stop",
    "closed node",
    "duplicate line",
    "disconnected",
  ])("rejects %s", (scenario) => {
    expect(() =>
      validate((c) => {
        const a = c.stations.ika,
          r = c.lines[1].services[1];
        if (scenario === "missing source") a.sources = ["none"];
        if (scenario === "bad bounds") a.lat = 38;
        if (scenario === "wrong branch") r.branchOf = "9";
        if (scenario === "unknown id") r.stations.push("foo");
        if (scenario === "repeated stop") r.stations.push("ika");
        if (scenario === "closed node") a.status = "closed";
        if (scenario === "duplicate line") c.lines[2].id = "1";
        if (scenario === "disconnected") c.stations.foo = { ...a, id: "foo", fa: "نمونه" };
      }),
    ).toThrow();
  });
  it("excludes a planned service and station", () => {
    const test = validate((c) => {
      c.stations.future = { ...c.stations.tajrish, id: "future", fa: "آینده", status: "planned" };
      c.lines[1].services.push({
        id: "extra",
        status: "planned",
        stations: ["tajrish", "future"],
        branchOf: "1",
      });
    });
    expect(test.d.graph.future).toBeUndefined();
    expect(route(test.d, "future", "ika", true)).toBeNull();
    expect(test.warnings.length).toBeGreaterThan(0);
  });
  it("merges interchanges without inferring transfers at crossings", () => {
    expect(d.members.shademan).toEqual(["2", "4"]);
    expect(d.members.shahrivar).toEqual(["7"]);
    expect(d.members.kashani).toEqual(["6"]);
    expect(d.interchanges).toHaveLength(17);
  });
  it("all active stops are reachable and edges are reciprocal", () => {
    for (const [id, edges] of Object.entries(d.graph)) {
      expect(route(d, "ika", id, true)).toBeTruthy();
      for (const e of edges)
        expect(d.graph[e.to].some((b) => b.service === e.service && b.to === id)).toBe(true);
    }
  });
  it.each([
    ["parand", "tajrish", "shahed"],
    ["mehrabad-46", "jafari", "bimeh"],
    ["hashtgerd", "sadeghiyeh", "golshahr"],
  ])("changes train from %s to %s at %s", (a, b, via) => {
    const trip = route(d, a, b, true);
    if (!trip) throw Error("Missing route");
    expect(trip.changes).toBe(1);
    expect(legs(trip)[1].start).toBe(via);
    expect(trip.steps.at(-1)?.direction).toBe(b);
  });
  it("minimizes lexicographic cost according to preference", () => {
    const s = route(d, "aftab", "tajrish", false),
      t = route(d, "aftab", "tajrish", true);
    if (!s || !t) throw Error("Missing routes");
    expect(s.steps.length).toBeLessThan(t.steps.length);
    expect(t.changes).toBeLessThan(s.changes);
  });
  it("preserves links and ignores malformed data", () => {
    const s = { from: "ika", to: "parand", few: true, view: { lon: 51.1, lat: 35.5, zoom: 11 } };
    expect(decode(encode(s), d)).toEqual(s);
    expect(decode("#station=constructor&line=fake&map=1,2,-1", d)).toEqual({});
  });
  it("requires source evidence for valid change proposals", () => {
    const a = {
      kind: "add",
      stationId: null,
      fa: "مثال",
      en: "Example",
      status: "planned",
      lon: 51.3,
      lat: 35.7,
      evidence: "https://example.org/",
      notes: "",
    };
    expect(proposal.safeParse(a).success).toBe(true);
    expect(proposal.safeParse({ ...a, evidence: "javascript:void(0)" }).success).toBe(false);
  });
});
it("preserves partial access, deduplicates entrance nodes and keeps all points nearby", () => {
  const entries = Object.values(d.stations).flatMap((s) => s.entrances ?? []);
  expect(new Set(entries.map((e) => e.node)).size).toBe(entries.length);
  expect(entries.length).toBe(d.stats.entrances);
  expect(d.stations.tajrish.accessibility).toBeNull();
  for (const s of Object.values(d.stations))
    for (const e of s.entrances ?? []) expect(distance(s, e)).toBeLessThan(0.5);
});
