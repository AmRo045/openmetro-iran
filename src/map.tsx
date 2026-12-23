import { useEffect, useRef, useState, useMemo } from "react";
import type { PointerEvent } from "react";
import { project, unproject, rad, type Trip, type View } from "./core.ts";
import type { Dataset, Location, Station } from "./model.ts";

export type Size = { w: number; h: number };
export type Lang = "fa" | "en";
export function fitView(points: Location[], size: Size, panel = false, rtl = false, max = 15) {
  const { w, h } = size,
    small = w < 760,
    side = panel && !small ? 363 : 0,
    bottom = panel && small ? h * 0.52 : 0;
  const xs = points.map((a) => project(a).x),
    ys = points.map((a) => project(a).y);
  const dx = Math.max(...xs) - Math.min(...xs),
    dy = Math.max(...ys) - Math.min(...ys);
  const s = Math.min(
    Math.max(144, w - side - (small ? 56 : 176)) / dx,
    Math.max(112, h - bottom - (small ? 162 : 197)) / dy,
    256 * 2 ** max,
  );
  return {
    ...unproject(
      Math.min(...xs) + dx / 2 + (side * (rtl ? 1 : -1)) / s / 2,
      Math.min(...ys) + dy / 2 + bottom / s / 2,
    ),
    zoom: Math.max(7, Math.log2(s / 256)),
  };
}
export function home(d: Dataset, size: Size) {
  const points = Object.values(d.stations).filter(
    (s) => s.lat > 35.615 && s.lat < 35.82 && s.lon > 51.265,
  );
  if (size.w < 640)
    return fitView(
      points.filter((s) => s.lon > 51.345 && s.lon < 51.466),
      size,
      false,
      false,
      12.4,
    );
  return fitView(points, size);
}
function clamp(v: View) {
  return {
    lat: Math.min(36.8, Math.max(34.5, v.lat)),
    lon: Math.min(52.5, Math.max(49.8, v.lon)),
    zoom: Math.min(18, Math.max(7, v.zoom)),
  };
}
export function move(v: View, dx: number, dy: number, delta = 0, ox = 0, oy = 0) {
  const { x, y } = project(v),
    s = 256 * 2 ** v.zoom,
    zoom = clamp({ ...v, zoom: v.zoom + delta }).zoom,
    t = 256 * 2 ** zoom;
  return clamp({ ...unproject(x + ox / s - (ox + dx) / t, y + oy / s - (oy + dy) / t), zoom });
}
type XY = { x: number; y: number };
type Props = {
  d: Dataset;
  lang: Lang;
  size: Size;
  view: View;
  setView: (v: View) => void;
  city: boolean;
  panelOpen: boolean;
  fail: () => void;
  station?: string;
  line?: string;
  trip: Trip | null;
  pick: (st: Station) => void;
  draft?: Location;
  place?: (p: Location) => void;
  here?: Location;
};
const measure = document.createElement("canvas").getContext("2d")!;
function labelLayout(
  stops: (Station & XY)[],
  priority: (s: Station) => number,
  lang: Lang,
  { w, h }: Size,
  zoom: number,
  paths: XY[][],
  entrances: XY[],
  panelOpen: boolean,
) {
  const result: {
    id: string;
    x: number;
    y: number;
    width: number;
    weight: number;
    name: string;
    size: number;
  }[] = [];
  const boxes = stops.map((s) => {
    const r = priority(s) >= 3 ? 12 : 7;
    return { l: s.x - r, r: s.x + r, t: s.y - r, b: s.y + r };
  });
  for (const p of entrances) boxes.push({ l: p.x - 8, r: p.x + 8, t: p.y - 8, b: p.y + 8 });
  const rtl = lang === "fa",
    small = w < 760;
  boxes.push(
    { l: 0, r: w, t: 0, b: small ? 65 : 0 },
    { l: rtl ? 0 : w - 73, r: rtl ? 73 : w, t: h - (small ? 280 : 245), b: h },
    { l: small ? 0 : w / 2 - 224, r: small ? w : w / 2 + 224, t: h - (small ? 79 : 92), b: h },
  );
  if (panelOpen && small)
    boxes.push(
      { l: rtl ? 0 : w - 65, r: rtl ? 65 : w, t: 62, b: 211 },
      { l: 0, r: w, t: h * 0.44 - 23, b: h },
    );
  if (panelOpen && !small) boxes.push({ l: rtl ? w - 381 : 0, r: rtl ? w : 381, t: 80, b: h - 97 });
  if (!small)
    boxes.push(
      { l: rtl ? w - 485 : 0, r: rtl ? w : 485, t: 0, b: 83 },
      { l: rtl ? 0 : w - 160, r: rtl ? 160 : w, t: 0, b: 80 },
    );

  const rails = paths.flat().filter((p) => p.x > -50 && p.x < w + 50 && p.y > -50 && p.y < h + 50);
  for (const s of [...stops].sort((a, b) => priority(b) - priority(a))) {
    const rank = priority(s);
    if (rank < 0 || (rank === 0 && zoom < 11.15) || (rank < 2 && zoom < 10)) continue;
    const name = s[lang],
      size = (lang === "fa" ? 13 : 12) + (rank >= 2 ? 1 : 0) + (zoom > 13 ? 1 : 0),
      weight = rank >= 2 ? 730 : 560;
    measure.font = weight + " " + size + 'px "Inter Variable","Vazirmatn Variable",sans-serif';
    const width = measure.measureText(name).width + 8,
      offset = width / 2 + (rank >= 3 ? 14 : rank === 2 ? 10 : 8);
    const options = [
      [offset, 0],
      [-offset, 0],
      [0, -24],
      [0, 24],
      [offset, -14],
      [-offset, 14],
      [-offset, -14],
      [offset, 14],
      [0, -19],
      [0, 19],
    ];
    let best = Infinity,
      chosen: (XY & (typeof boxes)[number]) | undefined;
    for (const [dx, dy] of options) {
      const x = s.x + dx,
        y = s.y + dy,
        l = x - width / 2,
        r = x + width / 2,
        t = y - 10,
        b = y + 10;
      if (
        l < 3 ||
        r > w - 3 ||
        t < 3 ||
        b > h - 3 ||
        boxes.some((p) => l < p.r && r > p.l && t < p.b && b > p.t)
      )
        continue;
      const cost = rails.filter((p) => p.x > l && p.x < r && p.y > t && p.y < b).length;
      if (cost < best) {
        best = cost;
        chosen = { x, y, l, r, t, b };
      }
      if (!cost) break;
    }
    if (chosen && (best < 2 || rank > 0 || zoom > 13)) {
      boxes.push(chosen);
      result.push({ ...chosen, id: s.id, name, size, width, weight });
    }
  }
  return result;
}
function Tiles({ size, view, fail }: Pick<Props, "size" | "view" | "fail">) {
  const z = Math.min(18, Math.round(view.zoom)),
    tile = 256 * 2 ** (view.zoom - z),
    { x, y } = project(view),
    cx = x * 2 ** z - size.w / 2 / tile,
    cy = y * 2 ** z - size.h / 2 / tile;
  const tiles = [];
  for (let a = Math.floor(cx); a < cx + size.w / tile; a++)
    for (let b = Math.floor(cy); b < cy + size.h / tile; b++) {
      const key = z + "/" + a + "/" + b;
      tiles.push(
        <img
          key={key}
          alt=""
          draggable={false}
          onError={fail}
          src={"https://tile.openstreetmap.org/" + key + ".png"}
          style={{
            position: "absolute",
            left: (a - cx) * tile,
            top: (b - cy) * tile,
            width: tile + 0.5,
            height: tile + 0.5,
          }}
        />,
      );
    }
  return <div className="tiles">{tiles}</div>;
}
export function MetroMap({
  d,
  size,
  lang,
  view,
  setView,
  station,
  line,
  trip,
  pick,
  city,
  panelOpen,
  fail,
  draft,
  place,
  here,
}: Props) {
  const { w, h } = size,
    { zoom } = view,
    scale = 256 * 2 ** zoom,
    center = project(view);
  const ref = useRef<HTMLDivElement>(null),
    pointers = useRef(new Map<number, XY>()),
    moved = useRef(false),
    drag = useRef(false);
  const [, fontReady] = useState(false);
  useEffect(() => {
    document.fonts.ready.then(() => fontReady(true));
  }, []);
  const xy = (a: Location) => {
    const p = project(a);
    return { x: (p.x - center.x) * scale + w / 2, y: (p.y - center.y) * scale + h / 2 };
  };
  const loc = ({ x, y }: XY) => unproject(center.x + (x - w / 2) / scale, center.y + (y - h / 2) / scale);
  const pin = draft && xy(draft),
    gps = here && xy(here);
  const active = useMemo(
    () =>
      new Set(
        trip
          ? [trip.from, ...trip.steps.map((e) => e.to)]
          : line
            ? Object.keys(d.members).filter((id) => d.members[id].includes(line))
            : [],
      ),
    [d, trip, line],
  );
  const selected = new Set(trip?.steps.map((e) => e.key));
  const major = new Set([
    station,
    trip?.from,
    trip?.steps.at(-1)?.to,
    ...(trip?.steps.filter((e, i, arr) => arr[i + 1]?.service !== e.service).map((e) => e.to) ?? []),
  ]);
  const stations = Object.values(d.stations)
    .map((s) => ({ ...s, ...xy(s) }))
    .filter((s) => s.x > -15 && s.x < w + 15 && s.y > -15 && s.y < h + 15);
  const weight = (s: Station) =>
    major.has(s.id)
      ? 5
      : active.size && !active.has(s.id)
        ? -1
        : d.interchanges.includes(s.id)
          ? 2
          : d.terminals.includes(s.id)
            ? 3
            : active.has(s.id)
              ? 1
              : 0;
  const width = Math.min(8, Math.max(2.4, (zoom - 8) * 1.44)),
    radius = Math.max(1.7, width * 0.9);
  const offsets = new Map<string, { a: XY; b: XY; color: string; id: string }>();
  const paths = Object.values(d.lines)
    .flatMap((l) =>
      l.services.flatMap((r) =>
        r.stations.slice(1).map((id, j) => {
          const from = r.stations[j],
            key = from + "_" + id,
            shape = d.geometry[key];
          const points = shape
            ? shape.map(([lon, lat]) => xy({ lon, lat }))
            : [xy(d.stations[from]), xy(d.stations[id])];
          for (const [stop, point] of [
            [from, points[0]],
            [id, points.at(-1)!],
          ] as const) {
            const center = xy(d.stations[stop]);
            if (Math.hypot(center.x - point.x, center.y - point.y) > radius)
              offsets.set(stop + l.id, { a: center, b: point, color: l.color, id: stop });
          }
          const dim = trip ? !selected.has(key) : line && line !== l.id;
          return {
            points,
            color: l.color,
            dim,
            key,
            open: l.status === "open" && r.status === "open",
            approx: !shape,
          };
        }),
      ),
    )
    .sort((a, b) => Number(!!b.dim) - Number(!!a.dim));
  // At overview scales the arrow would obscure the actual stopping position.
  // Leave very close doors in the accessible list until there is room on screen.
  const doors = [];
  const reserved: XY[] = [...stations, ...[...offsets.values()].map((v) => v.b)];
  if (station && zoom >= 15.8)
    for (const entry of d.stations[station].entrances ?? []) {
      const q = xy(entry);
      if (reserved.some((p) => Math.hypot(p.x - q.x, p.y - q.y) < 19)) continue;
      doors.push(entry);
      reserved.push(q);
    }
  const labels = labelLayout(
    stations,
    weight,
    lang,
    size,
    zoom,
    paths.map((x) => x.points),
    doors.map(xy),
    panelOpen,
  );
  function relative(e: PointerEvent) {
    const box = e.currentTarget.getBoundingClientRect();
    return { x: e.clientX - box.left, y: e.clientY - box.top };
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    const p = relative(e);
    if (!pointers.current.size) {
      moved.current = false;
      drag.current = !!pin && Math.hypot(pin.x - p.x, pin.y - p.y) < 29;
    } else {
      moved.current = true;
      drag.current = false;
    }
    pointers.current.set(e.pointerId, p);
    e.currentTarget.setPointerCapture(e.pointerId);
  }
  function motion(e: PointerEvent) {
    const a = pointers.current.get(e.pointerId);
    if (!a) return;
    const b = relative(e),
      other = [...pointers.current].find(([id]) => id !== e.pointerId)?.[1];
    if (!moved.current && Math.hypot(b.x - a.x, b.y - a.y) < 3) return;
    moved.current = true;
    pointers.current.set(e.pointerId, b);
    if (drag.current) {
      place?.(loc(b));
      return;
    }
    if (other) {
      const gap = (p: XY) => Math.max(1, Math.hypot(p.x - other.x, p.y - other.y));
      setView(
        move(
          view,
          (b.x - a.x) / 2,
          (b.y - a.y) / 2,
          Math.log2(gap(b) / gap(a)),
          (a.x + other.x - w) / 2,
          (a.y + other.y - h) / 2,
        ),
      );
    } else setView(move(view, b.x - a.x, b.y - a.y));
  }
  function up(e: PointerEvent) {
    if (!pointers.current.delete(e.pointerId) || moved.current) return;
    const p = relative(e);
    if (place) {
      place(loc(p));
      return;
    }
    const dist = (q: XY) => Math.hypot(q.x - p.x, q.y - p.y);
    const platform = [...offsets.values()].find((x) => dist(x.b) < 10);
    if (platform) {
      pick(d.stations[platform.id]);
      return;
    }
    const hit = labels.find((t) => Math.abs(p.x - t.x) < t.width / 2 && Math.abs(p.y - t.y) < 10);
    const s = stations.sort((a, b) => dist(a) - dist(b))[0];
    if (hit) pick(d.stations[hit.id]);
    else if (s && dist(s) < (e.pointerType === "touch" ? 22 : 13)) pick(d.stations[s.id]);
  }
  const meters = (40075016.69 * Math.cos(view.lat * rad)) / scale,
    bar =
      [10, 20, 50, 100, 200, 500, 1000, 2000, 5000, 10000, 20000, 50000]
        .filter((n) => n / meters <= 92)
        .at(-1) ?? 10;
  return (
    <>
      <div
        dir="ltr"
        ref={ref}
        className={"map" + (draft ? " editing" : "")}
        data-zoom={zoom}
        role="application"
        aria-label={lang === "fa" ? "نقشه مترو" : "Metro map"}
        // biome-ignore lint/a11y/noNoninteractiveTabindex: keyboard pan and zoom on the map application
        tabIndex={0}
        onPointerDown={down}
        onPointerMove={motion}
        onPointerCancel={(e) => pointers.current.delete(e.pointerId)}
        onPointerUp={up}
        onWheel={(e) => {
          const box = e.currentTarget.getBoundingClientRect();
          setView(
            move(
              view,
              0,
              0,
              -Math.sign(e.deltaY) * Math.min(0.6, Math.abs(e.deltaY) * 0.005),
              e.clientX - w / 2,
              e.clientY - box.top - h / 2,
            ),
          );
        }}
        onKeyDown={(e) => {
          const k: Record<string, [number, number, number]> = {
            ArrowUp: [0, 70, 0],
            ArrowDown: [0, -70, 0],
            ArrowLeft: [70, 0, 0],
            ArrowRight: [-70, 0, 0],
            "+": [0, 0, 1],
            "-": [0, 0, -1],
          };
          if (k[e.key]) {
            e.preventDefault();
            setView(move(view, ...k[e.key]));
          }
        }}
      >
        {city && <Tiles size={size} view={view} fail={fail} />}
        <svg width={w} height={h} aria-hidden="true">
          <g strokeLinecap="round" strokeLinejoin="round" fill="none">
            {paths.map((p) => (
              <polyline
                key={p.key}
                points={p.points.map((a) => a.x.toFixed(2) + "," + a.y.toFixed(2)).join(" ")}
                stroke={p.open ? p.color : "var(--muted)"}
                strokeDasharray={!p.open ? "5 7" : p.approx ? "8 3" : undefined}
                strokeWidth={width + (trip && !p.dim ? 2 : 0)}
                opacity={p.dim ? 0.14 : 1}
              />
            ))}
            {[...offsets].map(([key, { a, b, color, id }]) => (
              <g key={key} opacity={!active.size || active.has(id) ? 1 : 0.15}>
                <line
                  x1={a.x}
                  y1={a.y}
                  x2={b.x}
                  y2={b.y}
                  stroke="var(--ink)"
                  strokeWidth={2}
                  strokeDasharray="2 4"
                />
                <circle
                  cx={b.x}
                  cy={b.y}
                  r={radius * 0.83}
                  strokeWidth={2}
                  stroke={color}
                  fill="var(--paper)"
                />
              </g>
            ))}
          </g>
          {stations
            .sort((a, b) => weight(a) - weight(b))
            .map((s) => {
              const multi = zoom >= 10.8 && d.interchanges.includes(s.id),
                focus = major.has(s.id),
                color = d.lines[d.members[s.id][0]]?.color ?? "#949494";
              if (zoom < 10.3 && !focus && !d.terminals.includes(s.id) && !active.has(s.id)) return null;
              return (
                <g
                  className="stop"
                  key={s.id}
                  data-id={s.id}
                  transform={"translate(" + s.x + " " + s.y + ")"}
                  opacity={weight(s) < 0 ? 0.28 : 1}
                >
                  {focus && (
                    <>
                      <circle r={20} fill="var(--blue)" opacity=".2" />
                      <circle r={12} fill="var(--blue)" stroke="white" strokeWidth="3" />
                    </>
                  )}
                  <circle
                    r={
                      focus
                        ? 4
                        : multi
                          ? radius * 1.35
                          : d.terminals.includes(s.id)
                            ? radius * 1.25
                            : radius * 0.84
                    }
                    stroke={focus ? "white" : multi ? "var(--ink)" : color}
                    strokeWidth={multi ? 2.6 : 2}
                    fill="var(--paper)"
                  />
                  {weight(s) === 3 && zoom > 10.9 && (
                    <>
                      <circle r={10.8} fill={color} stroke="var(--paper)" strokeWidth="2" />
                      <text
                        y=".35em"
                        textAnchor="middle"
                        fill={["3", "4", "6"].includes(d.members[s.id][0]) ? "#11192c" : "white"}
                        fontSize="12"
                        fontWeight="800"
                      >
                        {d.lines[d.members[s.id][0]].number.toLocaleString(lang)}
                      </text>
                    </>
                  )}
                  {multi && !focus && <circle r={radius * 0.5} fill="var(--ink)" />}
                  <circle r={12} fill="transparent">
                    <title>{s[lang]}</title>
                  </circle>
                </g>
              );
            })}
          {labels.map((t) => (
            <text
              className="label"
              key={t.id}
              x={t.x}
              y={t.y}
              dy={lang === "fa" ? ".31em" : ".34em"}
              direction={lang === "fa" ? "rtl" : "ltr"}
              textAnchor="middle"
              fill={major.has(t.id) ? "var(--accent)" : "var(--ink)"}
              fontSize={t.size}
              fontWeight={t.weight}
            >
              {t.name}
            </text>
          ))}
          {doors.map((e) => (
            <g
              key={e.node ?? e.lat + "-" + e.lon}
              transform={"translate(" + xy(e).x + " " + xy(e).y + ")"}
            >
              <rect
                x={-6}
                y={-6}
                width={12}
                height={12}
                rx={3}
                fill="var(--ink)"
                stroke="var(--paper)"
                strokeWidth="1.5"
              />
              <path d="M-3 -3 H3 V3 M3 -3 L-3 3" fill="none" stroke="var(--paper)" strokeWidth="1.5" />
              <title>{e[lang] ?? (lang === "fa" ? "ورودی" : "Entrance")}</title>
            </g>
          ))}
          {gps && (
            <g transform={"translate(" + gps.x + " " + gps.y + ")"}>
              <circle r="20" fill="#1769ed" opacity=".17" />
              <circle r="8" fill="#1769ed" stroke="white" strokeWidth="3" />
            </g>
          )}
          {pin && (
            <g transform={"translate(" + pin.x + " " + pin.y + ")"}>
              <circle r="20" stroke="#f36a20" strokeWidth="3" strokeDasharray="4 4" fill="#fc76202e" />
              <circle r="9" stroke="white" strokeWidth="3" fill="#f36a20" />
            </g>
          )}
        </svg>
      </div>
      <div dir="ltr" className="scale" style={{ width: bar / meters }}>
        {bar >= 1000 ? bar / 1000 + " km" : bar + " m"}
      </div>
      <a
        className="credit"
        dir="ltr"
        href="https://www.openstreetmap.org/copyright"
        target="_blank"
        rel="noreferrer"
      >
        © OpenStreetMap contributors · ODbL
      </a>
    </>
  );
}
