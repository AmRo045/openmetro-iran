import { z } from "zod";
const text = z.string().trim().min(1).max(180);
const id = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/);
const date = z.iso.date();
const url = z.url({ protocol: /^https?$/ });
const status = z.enum(["open", "construction", "closed", "planned"]);
const sources = z.array(id).min(1);
const names = { fa: text.regex(/[آ-ی]/), en: text.regex(/[a-z]/i) };
const point = { lat: z.number().min(-85).max(85), lon: z.number().min(-180).max(180) };
export const network = z.strictObject({
  id,
  ...names,
  checked: date,
  bounds: z.tuple([z.number(), z.number(), z.number(), z.number()]),
  sources: z.record(id, z.strictObject({ title: text, url, checked: date })),
});
export const station = z.strictObject({
  id,
  network: id,
  ...names,
  aliases: z.array(text),
  ...point,
  status,
  opened: date.nullable(),
  accessibility: z.enum(["yes", "no", "limited"]).nullable(),
  entrances: z
    .array(
      z.strictObject({
        ...point,
        fa: text.nullable(),
        en: text.nullable(),
        node: z.int().positive().optional(),
        accessibility: z.enum(["yes", "no", "limited"]).nullable(),
      }),
    )
    .nullable(),
  verification: z.enum(["review", "legacy", "cross-checked"]),
  checked: date,
  sources,
  osmNodes: z.array(z.int().positive()).optional(),
});
export const service = z.strictObject({
  id,
  status,
  branchOf: id.optional(),
  stations: z.array(id).min(2),
});
export const line = z.strictObject({
  id,
  ...names,
  number: z.int().positive(),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
  referenceColor: z
    .string()
    .regex(/^(#[0-9a-f]{6}|yellow)$/i)
    .optional(),
  status,
  services: z.array(service).min(1),
  sources,
});
export const geometry = z.record(
  z.string().regex(/^[a-z0-9-]+_[a-z0-9-]+$/),
  z.array(z.tuple([point.lon, point.lat])).min(2),
);
export const proposal = z
  .strictObject({
    kind: z.enum(["add", "correct"]),
    stationId: id.nullable(),
    ...names,
    ...point,
    status,
    evidence: url.max(500),
    notes: z.string().max(800),
  })
  .refine((p) => (p.kind === "add") === (p.stationId === null));
export type Station = z.infer<typeof station>;
export type Line = z.infer<typeof line>;
export type Network = z.infer<typeof network>;
export type Geometry = z.infer<typeof geometry>;
export type Location = { lon: number; lat: number };
export type Edge = { to: string; line: string; service: string; direction: string; key: string };
export type Dataset = {
  network: Network;
  stations: Record<string, Station>;
  lines: Record<string, Line>;
  members: Record<string, string[]>;
  index: Record<string, string[]>;
  graph: Record<string, Edge[]>;
  geometry: Geometry;
  stats: Record<string, number>;
  interchanges: string[];
  terminals: string[];
};
