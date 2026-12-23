// Optional exhaustive release check, independent of the graph builder.
// Reconstruct a train-state graph from source sequences. Use a scalar cost
// and queue relaxation to check the planner's lexicographic Dijkstra results.
import assert from "node:assert/strict";
import { load } from "./data.ts";
import { route } from "../src/core.ts";
const { d } = load();
const stops = Object.keys(d.graph);
const services = Object.values(d.lines)
  .filter((l) => l.status === "open")
  .flatMap((l) => l.services.filter((r) => r.status === "open"));
const base = 1 + services.reduce((n, r) => n + r.stations.length, 0);
const key = (service, station) => service + ":" + station;
const vertices = new Map(stops.map((s) => [s, []]));
const arcs = new Map();
for (const r of services) {
  for (const [j, s] of r.stations.entries()) {
    const k = key(r.id, s);
    vertices.get(s).push(k);
    const neighbors = [r.stations[j - 1], r.stations[j + 1]].filter(Boolean);
    arcs.set(k, { s, rail: neighbors.map((t) => key(r.id, t)) });
  }
}
let checked = 0;
for (const few of [false, true]) {
  const change = few ? base : 1;
  const ride = few ? 1 : base;
  for (const start of stops) {
    const queue = [...vertices.get(start)];
    const dist = new Map(queue.map((k) => [k, 0]));
    for (let cursor = 0; cursor < queue.length; cursor++) {
      const current = queue[cursor];
      const { s, rail } = arcs.get(current);
      for (const next of [...rail, ...vertices.get(s)]) {
        const cost = dist.get(current) + (rail.includes(next) ? ride : change);
        if (cost < (dist.get(next) ?? Infinity)) {
          dist.set(next, cost);
          queue.push(next);
        }
      }
    }
    for (const end of stops) {
      const optimum = Math.min(...vertices.get(end).map((k) => dist.get(k)));
      const result = route(d, start, end, few);
      assert(result);
      assert.equal(result.steps.length * ride + result.changes * change, optimum, start + " → " + end);
      checked++;
    }
  }
}
console.log("Verified " + checked + " ordered origin/destination/objective combinations.");
