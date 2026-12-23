import type { Dataset, Edge, Location } from "./model.ts";
export const rad = Math.PI / 180;
export const project = ({ lat, lon }: Location) => ({
  x: (lon + 180) / 360,
  y: (1 - Math.asinh(Math.tan(lat * rad)) / Math.PI) / 2,
});
export const unproject = (x: number, y: number) => ({
  lat: Math.atan(Math.sinh(Math.PI * (1 - 2 * y))) / rad,
  lon: x * 360 - 180,
});
export function distance(a: Location, b: Location) {
  return (
    12742 *
    Math.asin(
      Math.sqrt(
        Math.sin(((a.lat - b.lat) * rad) / 2) ** 2 +
          Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((a.lon - b.lon) * rad) / 2) ** 2,
      ),
    )
  );
}
export function normalize(s: string) {
  return s
    .normalize("NFKD")
    .toLowerCase()
    .replace(/\p{M}|ـ/gu, "")
    .replace(/[يى]/g, "ی")
    .replace(/ك/g, "ک")
    .replace(/[ةۀ]/g, "ه")
    .replace(/[۰-۹٠-٩]/g, (x) => String(x.charCodeAt(0) % 16))
    .replace(/[^\p{L}\p{N}]/gu, "")
    .replace(/emam/g, "imam")
    .replace(/gh|q/g, "q")
    .replace(/ou|oo/g, "u")
    .replace(/aa/g, "a")
    .replace(/(.)\1+/g, (s, m) => (/[a-z]/.test(m) ? m : s));
}
export function search(d: Dataset, query: string, onlyOpen = false) {
  const q = normalize(query),
    l = q.match(/^(?:خط|line)?(\d+)$/)?.[1];
  const matches = Object.values(d.stations).filter(
    (s) =>
      (!onlyOpen || d.graph[s.id]?.length) &&
      (!l || !Object.hasOwn(d.lines, l) || d.members[s.id].includes(l)),
  );
  const score = (id: string) =>
    l && d.members[id].includes(l)
      ? 0
      : d.index[id].reduce(
          (best, t) => Math.min(best, t === q ? 0 : t.startsWith(q) ? 1 : t.includes(q) ? 2 : 3),
          3,
        );
  return matches
    .map((s) => ({ s, r: score(s.id) }))
    .filter((x) => x.r < 3)
    .sort((a, b) => a.r - b.r)
    .map((x) => x.s);
}
export type Trip = { from: string; steps: Edge[]; changes: number };
export function route(d: Dataset, start: string, end: string, preferChanges: boolean): Trip | null {
  if (!d.graph[start]?.length || !d.graph[end]?.length) return null;
  const pending: Trip[] = [{ from: start, steps: [], changes: 0 }],
    visited = new Set<string>();
  // State includes the train service, so changing to a branch counts even within a line.
  const compare = (a: Trip, b: Trip) => {
    const s = a.steps.length - b.steps.length,
      c = a.changes - b.changes;
    return preferChanges ? c || s : s || c;
  };
  while (pending.length) {
    pending.sort(compare);
    const best = pending.shift()!,
      last = best.steps.at(-1),
      at = last?.to ?? start,
      key = at + ":" + last?.service;
    if (at === end) return best;
    if (visited.has(key)) continue;
    visited.add(key);
    for (const edge of d.graph[at])
      if (!visited.has(edge.to + ":" + edge.service))
        pending.push({
          from: start,
          steps: [...best.steps, edge],
          changes: best.changes + Number(!!last && last.service !== edge.service),
        });
  }
  return null;
}
export function legs(t: Trip) {
  const parts: { start: string; via: Edge[] }[] = [];
  let start = t.from;
  for (const e of t.steps) {
    if (parts.at(-1)?.via[0].service !== e.service) parts.push({ start, via: [] });
    parts.at(-1)!.via.push(e);
    start = e.to;
  }
  return parts;
}
export type View = Location & { zoom: number };
export type Selection = {
  station?: string;
  line?: string;
  from?: string;
  to?: string;
  few?: boolean;
  view?: View;
};
export function encode(s: Selection) {
  const p = new URLSearchParams();
  for (const k of ["station", "line", "from", "to"] as const) if (s[k]) p.set(k, s[k]);
  if (s.few) p.set("few", "1");
  if (s.view)
    p.set("map", [s.view.lat.toFixed(6), s.view.lon.toFixed(6), s.view.zoom.toFixed(3)].join(","));
  return "#" + p.toString();
}
export function decode(hash: string, d: Dataset): Selection {
  const p = new URLSearchParams(hash.replace(/^#/, "")),
    s: Selection = {};
  for (const k of ["station", "line", "from", "to"] as const) {
    const v = p.get(k);
    if (v && Object.hasOwn(k === "line" ? d.lines : d.stations, v)) s[k] = v;
  }
  if (p.get("few") === "1") s.few = true;
  const [lat, lon, zoom] = (p.get("map") ?? "").split(",").map(Number);
  if (lat > 34 && lat < 37 && lon > 49 && lon < 53 && zoom >= 7 && zoom <= 18)
    s.view = { lat, lon, zoom };
  return s;
}
