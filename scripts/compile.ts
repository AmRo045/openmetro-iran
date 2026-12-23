import { normalize, distance } from "../src/core.ts";
import type { Dataset, Geometry, Line, Network, Station } from "../src/model.ts";
export function compile(network: Network, stops: Station[], routes: Line[], geometry: Geometry) {
  const warnings: string[] = [];
  function check(ok: unknown, msg: string): asserts ok {
    if (!ok) throw new Error(msg);
  }
  const unique = (values: (number | string)[], type: string) =>
    check(
      new Set(values).size === values.length,
      "Duplicate " + type + " " + values.find((x, i) => values.indexOf(x) !== i),
    );
  unique(
    stops.map((s) => s.id),
    "station",
  );
  unique(
    routes.map((l) => l.id),
    "line",
  );
  unique(
    routes.map((l) => l.number),
    "number",
  );
  unique(
    routes.flatMap((l) => l.services.map((s) => s.id)),
    "service",
  );
  const [w, s, e, n] = network.bounds;
  const inside = (lat: number, lon: number) =>
    check(lat >= s && lat <= n && lon >= w && lon <= e, "Outside network bounds " + lat + ", " + lon);
  for (const a of [...routes, ...stops])
    for (const src of a.sources)
      check(Object.hasOwn(network.sources, src), a.id + " unknown source " + src);
  const d: Dataset = {
    network,
    stations: {},
    lines: {},
    members: {},
    index: {},
    graph: {},
    geometry,
    stats: {},
    interchanges: [],
    terminals: [],
  };
  const active = new Set<string>(),
    endpoints = new Set<string>(),
    used = new Set<string>();
  for (const [i, a] of stops.entries()) {
    check(a.network === network.id, a.id + " wrong network");
    check(
      a.checked <= network.checked && (!a.opened || a.opened <= a.checked || a.status !== "open"),
      a.id + " inconsistent date",
    );
    inside(a.lat, a.lon);
    for (const entry of a.entrances ?? []) {
      inside(entry.lat, entry.lon);
      if (distance(a, entry) > 0.5) warnings.push(a.id + " • check distant entrance " + entry.lat);
    }
    for (const b of stops.slice(0, i)) {
      const km = distance(a, b);
      check(km > 0 || normalize(a.fa) !== normalize(b.fa), "Duplicate complex " + a.id);
      if (km < 0.25 || normalize(a.fa) === normalize(b.fa))
        warnings.push("Check nearby or same-name stations " + a.id + " / " + b.id);
    }
    d.stations[a.id] = a;
    d.members[a.id] = [];
    d.index[a.id] = [a.fa, a.en, ...a.aliases].map(normalize);
    if (a.status === "open") d.graph[a.id] = [];
  }
  for (const l of routes) {
    d.lines[l.id] = l;
    const trunk = l.services.find((r) => !r.branchOf);
    check(trunk, l.id + " missing trunk");
    for (const r of l.services) {
      unique(r.stations, "stop on " + r.id);
      if (r !== trunk) {
        const parent = l.services.find((p) => p.id === r.branchOf && !p.branchOf);
        check(
          parent &&
            r.stations.some((id) => parent.stations.includes(id)) &&
            r.stations.some((id) => !parent.stations.includes(id)) &&
            (r.status !== "open" || parent.status === "open"),
          r.id + " invalid branch",
        );
      }
      const open = l.status === "open" && r.status === "open";
      if (open) {
        active.add(r.id);
        endpoints.add(r.stations[0]);
        endpoints.add(r.stations.at(-1)!);
      }
      for (const [j, id] of r.stations.entries()) {
        const a = d.stations[id];
        check(Object.hasOwn(d.stations, id), r.id + " unknown station " + id);
        if (open) {
          check(a.status === "open", r.id + " includes inactive " + id);
          if (!d.members[id].includes(l.id)) d.members[id].push(l.id);
        }
        if (!j) continue;
        const prev = r.stations[j - 1],
          b = d.stations[prev],
          key = prev + "_" + id;
        used.add(key);
        const km = distance(a, b);
        if (km > 6 || km < 0.3) warnings.push(key + " check " + km.toFixed(2) + " km");
        const shape = geometry[key];
        if (shape) {
          for (const [lon, lat] of shape) inside(lat, lon);
          for (const [anchor, [lon, lat]] of [
            [a, shape.at(-1)!],
            [b, shape[0]],
          ] as const) {
            const delta = distance(anchor, { lon, lat });
            check(delta < 0.65, key + " geometry endpoints displaced");
            if (delta > 0.2) warnings.push(key + " platform offset " + Math.round(delta * 1000) + " m");
          }
        } else warnings.push("No track shape for " + key + " • straight segment");
        if (open) {
          const common = { service: r.id, line: l.id, key };
          d.graph[prev].push({ ...common, to: id, direction: r.stations.at(-1)! });
          d.graph[id].push({ ...common, to: prev, direction: r.stations[0] });
        }
      }
    }
  }
  for (const key of Object.keys(geometry)) check(used.has(key), "Orphan geometry " + key);
  const nodes = Object.keys(d.graph);
  check(nodes.length, "No operational stops");
  const reached = new Set([nodes[0]]);
  for (const id of reached) {
    check(d.graph[id].length, "No service " + id);
    for (const edge of d.graph[id]) reached.add(edge.to);
  }
  check(
    reached.size === nodes.length,
    "Disconnected " + nodes.filter((id) => !reached.has(id)).join(", "),
  );
  d.interchanges = nodes.filter((id) => d.members[id].length > 1);
  d.terminals = [...endpoints];
  d.stats = {
    stations: stops.length,
    open: nodes.length,
    lines: routes.length,
    services: active.size,
    interchanges: d.interchanges.length,
    review: stops.filter((x) => x.verification !== "cross-checked").length,
    dated: stops.filter((x) => x.opened).length,
    accessibility: stops.filter((x) => x.accessibility).length,
    entrances: stops.reduce((sum, x) => sum + (x.entrances?.length ?? 0), 0),
    entranceStations: stops.filter((x) => x.entrances?.length).length,
    segments: used.size,
  };
  return { d, warnings };
}
