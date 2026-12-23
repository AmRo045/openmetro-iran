import { useState, useRef, useEffect } from "react";
import {
  Search,
  X,
  ArrowUpRight,
  Copy,
  Download,
  FilePenLine,
  Plus,
  ChevronRight,
  MapPin,
  ExternalLink,
} from "lucide-react";
import { proposal, type Dataset, type Station, type Location } from "./model.ts";
import { search } from "./core.ts";
import type { Lang } from "./map.tsx";
export type Translate = (fa: string, en: string) => string;
export type Context = {
  d: Dataset;
  lang: Lang;
  t: Translate;
  num: (n: number) => string;
  notify: (s: string) => void;
};
export function Badge({ ctx, id }: { ctx: Context; id: string }) {
  const l = ctx.d.lines[id];
  return (
    <span
      className="badge"
      style={{ background: l.color, color: ["3", "4", "6"].includes(id) ? "#11192c" : "white" }}
    >
      {ctx.num(l.number)}
    </span>
  );
}
export function Row({
  ctx,
  s,
  choose,
  end,
}: {
  ctx: Context;
  s: Station;
  choose: (s: Station) => void;
  end?: string;
}) {
  return (
    <button type="button" className="row" onClick={() => choose(s)}>
      <span className="grow">
        {s[ctx.lang]} {s.status !== "open" ? "○" : ""}
      </span>
      {end && <small>{end}</small>}
      {ctx.d.members[s.id].map((i) => (
        <Badge key={i} id={i} ctx={ctx} />
      ))}
    </button>
  );
}
export function Finder({
  ctx,
  select,
  value,
  label,
  main = false,
}: {
  ctx: Context;
  select: (s: Station) => void;
  value?: Station;
  label: string;
  main?: boolean;
}) {
  const { d, lang, t } = ctx;
  const [query, update] = useState(""),
    [show, toggle] = useState(false),
    [cursor, focus] = useState(0);
  const input = useRef<HTMLInputElement>(null);
  const results = search(d, query, !main);
  useEffect(() => {
    if (show && cursor >= 0)
      input.current?.parentElement?.querySelector(".current")?.scrollIntoView({ block: "nearest" });
  }, [show, cursor]);
  function pick(s: Station) {
    toggle(false);
    update("");
    input.current?.blur();
    select(s);
  }
  return (
    <fieldset
      className={"finder " + (main ? "primarySearch" : "")}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) toggle(false);
      }}
    >
      {main ? <Search size={20} /> : <span className="spot" />}
      <input
        aria-label={label}
        ref={input}
        placeholder={label}
        autoComplete="off"
        value={show ? query : (value?.[lang] ?? "")}
        onFocus={() => {
          toggle(true);
          update("");
          focus(0);
        }}
        onChange={(e) => {
          update(e.target.value);
          focus(0);
          toggle(true);
        }}
        onKeyDown={(e) => {
          if (e.key === "Escape") {
            e.stopPropagation();
            toggle(false);
            input.current?.blur();
          }
          if (e.key === "Enter" && results[cursor]) pick(results[cursor]);
          if (e.key === "ArrowDown" || e.key === "ArrowUp") {
            e.preventDefault();
            focus(Math.max(0, Math.min(results.length - 1, cursor + (e.key === "ArrowDown" ? 1 : -1))));
          }
        }}
      />
      {show ? (
        <button
          type="button"
          aria-label={t("بستن", "Close")}
          onClick={() => {
            toggle(false);
            input.current?.blur();
          }}
        >
          <X size={17} />
        </button>
      ) : (
        main && <kbd>/</kbd>
      )}
      {show && (
        <div className="results box">
          {!results.length ? (
            <p>{t("ایستگاهی پیدا نشد", "No matching stations")}</p>
          ) : (
            results.map((s, i) => (
              <div key={s.id} className={cursor === i ? "current" : ""}>
                <Row ctx={ctx} s={s} choose={pick} />
              </div>
            ))
          )}
        </div>
      )}
    </fieldset>
  );
}
export const repo = import.meta.env.VITE_REPOSITORY as string | undefined;
export const repoUrl = repo ? "https://github.com/" + repo : "";
export function Issue({
  ctx,
  kind,
  title,
  body = "",
}: {
  ctx: Context;
  kind: string;
  title: string;
  body?: string;
}) {
  const { t } = ctx;
  const params = new URLSearchParams({ template: kind + ".yml", title, context: body || title });
  return repoUrl ? (
    <a className="link" href={repoUrl + "/issues/new?" + params} target="_blank" rel="noreferrer">
      GitHub Issue <ArrowUpRight size={16} />
    </a>
  ) : (
    <small>
      {t(
        "برای ارسال به گیت‌هاب، آدرس مخزن باید در تنظیمات ساخت وارد شود.",
        "Set the repository at build time to enable GitHub submission.",
      )}
    </small>
  );
}
export function Direct({ ctx, dir, id }: { ctx: Context; dir: "stations" | "lines"; id: string }) {
  const path = "data/networks/tehran/" + dir + "/" + id + ".json";
  return repoUrl ? (
    <a className="link" href={repoUrl + "/edit/main/" + path} target="_blank" rel="noreferrer">
      <FilePenLine size={16} />
      {ctx.t("ویرایش در گیت‌هاب", "Edit on GitHub")}
    </a>
  ) : (
    <small dir="ltr">{path}</small>
  );
}
export async function copy(value: string, ctx: Context) {
  try {
    await navigator.clipboard.writeText(value);
    ctx.notify(ctx.t("کپی شد", "Copied"));
  } catch {
    window.prompt(ctx.t("متن را کپی کنید", "Copy this text"), value);
  }
}
export function statusLabel(status: string, t: Translate) {
  return {
    open: t("فعال", "Operational"),
    planned: t("در برنامه", "Planned"),
    construction: t("در حال ساخت", "Under construction"),
    closed: t("بسته", "Closed"),
  }[status];
}
export function Editor({
  ctx,
  station,
  point,
  place,
  choose,
}: {
  ctx: Context;
  station?: Station;
  point: Location;
  place: (p: Location) => void;
  choose: (s?: Station) => void;
}) {
  const { t, d } = ctx;
  const [fa, F] = useState(station?.fa ?? ""),
    [en, E] = useState(station?.en ?? ""),
    [status, S] = useState<string>(station?.status ?? "planned"),
    [evidence, U] = useState(""),
    [notes, N] = useState(""),
    [preview, P] = useState(false);
  const [w, s, east, n] = d.network.bounds;
  const result = proposal.safeParse({
    kind: station ? "correct" : "add",
    stationId: station?.id ?? null,
    lat: +point.lat.toFixed(7),
    lon: +point.lon.toFixed(7),
    fa,
    en,
    status,
    evidence,
    notes,
  });
  const json = result.success ? JSON.stringify(result.data, null, 2) : "";
  const valid = json && point.lon >= w && point.lon <= east && point.lat >= s && point.lat <= n;
  return (
    <>
      <p className="hint">
        {t(
          "پیشنهاد منتشرنشده • نشان نارنجی را بکشید یا روی نقشه بزنید.",
          "Unpublished proposal • Drag the orange marker or tap the map.",
        )}
      </p>
      <div className="flex items-center gap-2">
        <Finder ctx={ctx} select={choose} value={station} label={t("انتخاب ایستگاه", "Select station")} />
        <button type="button" className="outline" onClick={() => choose()}>
          <Plus size={16} />
          {t("جدید", "New")}
        </button>
      </div>
      <div className="form" onChange={() => P(false)}>
        <label>
          {t("نام فارسی", "Persian name")}
          <input dir="rtl" value={fa} onChange={(e) => F(e.target.value)} />
        </label>
        <label>
          {t("نام انگلیسی", "English name")}
          <input dir="ltr" value={en} onChange={(e) => E(e.target.value)} />
        </label>
        <div dir="ltr" className="flex gap-2">
          {(["lat", "lon"] as const).map((k) => (
            <label key={k}>
              {k === "lat" ? t("عرض جغرافیایی", "Latitude") : t("طول جغرافیایی", "Longitude")}
              <input
                key={point[k]}
                type="number"
                step="any"
                defaultValue={point[k].toFixed(7)}
                onBlur={(e) => {
                  const val = e.target.valueAsNumber;
                  if (
                    Number.isFinite(val) &&
                    val >= (k === "lat" ? s : w) &&
                    val <= (k === "lat" ? n : east)
                  )
                    place({ ...point, [k]: val });
                  else {
                    e.target.value = point[k].toFixed(7);
                    ctx.notify(t("مختصات خارج از محدوده است", "Coordinates outside region"));
                  }
                }}
              />
            </label>
          ))}
        </div>
        <label>
          {t("وضعیت", "Status")}
          <select value={status} onChange={(e) => S(e.target.value)}>
            {["planned", "construction", "open", "closed"].map((k) => (
              <option key={k} value={k}>
                {statusLabel(k, t)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("نشانی منبع", "Source URL")}
          <input
            dir="ltr"
            type="url"
            required
            placeholder="https://"
            value={evidence}
            onChange={(e) => U(e.target.value)}
          />
        </label>
        <label>
          {t("توضیحات و خطوط مرتبط", "Notes and lines")}
          <textarea value={notes} onChange={(e) => N(e.target.value)} maxLength={800} />
        </label>
      </div>
      <button type="button" className="solid wide" onClick={() => P(true)}>
        {t("پیش‌نمایش پیشنهاد", "Preview proposal")}
      </button>
      {preview &&
        (valid ? (
          <div className="section">
            <pre dir="ltr">{json}</pre>
            <div className="actions">
              <button type="button" onClick={() => copy(json, ctx)}>
                <Copy size={16} />
                {t("کپی", "Copy")}
              </button>
              <a
                download="proposal.json"
                href={"data:application/json;charset=utf-8," + encodeURIComponent(json)}
              >
                <Download size={16} />
                JSON
              </a>
            </div>
            <Issue
              ctx={ctx}
              kind={station ? "station" : "missing"}
              title={"[Proposal] " + en}
              body={json}
            />
          </div>
        ) : (
          <p role="alert">
            {t(
              "نام فارسی و انگلیسی، موقعیت در محدوده و لینک معتبر منبع لازم است.",
              "Enter both names, an in-bounds point and a valid source URL.",
            )}
          </p>
        ))}
    </>
  );
}
export function DataPanel({
  ctx,
  choose,
  line,
  edit,
}: {
  ctx: Context;
  choose: (s: Station) => void;
  line: (id: string) => void;
  edit: () => void;
}) {
  const { d, t, num, lang } = ctx;
  const [review, toggle] = useState(false);
  const stats: Record<string, string> = {
    stations: t("ایستگاه", "Stations"),
    lines: t("خط", "Lines"),
    interchanges: t("تقاطع", "Transfers"),
    review: t("نیازمند بررسی", "Needs review"),
    dated: t("تاریخ افتتاح", "Opening dates"),
    accessibility: t("دسترسی ثبت‌شده", "Access records"),
    entrances: t("ورودی ثبت‌شده", "Entrance records"),
    entranceStations: t("ایستگاه دارای ورودی ثبت‌شده", "Stations with entrances"),
  };
  return (
    <>
      <p>
        {t("آخرین بررسی", "Last reviewed")} <bdi>{d.network.checked}</bdi>
      </p>
      <div className="counts">
        {Object.keys(stats).map((k) => (
          <div key={k}>
            {stats[k]} <b>{num(d.stats[k])}</b>
          </div>
        ))}
      </div>
      <div className="actions">
        {["metro.json", "stations.csv", "metro.geojson"].map((f) => (
          <a key={f} href={"./data/" + f} download>
            <Download size={14} />
            {f.split(".")[1].toUpperCase()}
          </a>
        ))}
      </div>
      <p dir="ltr">
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">
          © OpenStreetMap contributors · ODbL 1.0
        </a>
      </p>
      <details>
        <summary>{t("منابع و کیفیت داده", "Sources and quality")}</summary>
        <p>
          {t(
            "هندسه از نقشهٔ مشارکتی است. مسیرها با فهرست ایستگاه‌ها مقایسه شده‌اند. موقعیت سکوها تقریبی است. «نامشخص» به معنی نبود امکانات نیست.",
            "Community-mapped tracks. Stops checked against line lists. Platform positions are approximate. Unknown does not imply unavailable.",
          )}
        </p>
        {Object.entries(d.network.sources)
          .filter(([id]) => !id.startsWith("area-"))
          .map(([, a]) => (
            <a key={a.url} href={a.url} className="link" target="_blank" rel="noreferrer">
              {a.title}
              <ExternalLink size={14} />
            </a>
          ))}
      </details>
      <button type="button" className="outline wide" onClick={edit}>
        <MapPin size={16} />
        {t("پیشنهاد ایستگاه جدید", "Propose a new station")}
      </button>
      <div className="section">
        <h3>{t("خطوط مترو", "Metro lines")}</h3>
        {Object.values(d.lines).map((l) => (
          <button type="button" key={l.id} className="row" onClick={() => line(l.id)}>
            <Badge ctx={ctx} id={l.id} />
            <span className="grow">{l[lang]}</span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
      <button
        type="button"
        className="outline wide"
        aria-pressed={review}
        onClick={() => toggle(!review)}
      >
        {review
          ? t("همه ایستگاه‌ها", "All stations")
          : t("فقط نیازمند بررسی", "Only records needing review")}
      </button>
      {Object.values(d.stations)
        .filter((s) => !review || s.verification !== "cross-checked")
        .sort((a, b) => a[lang].localeCompare(b[lang], lang))
        .map((s) => (
          <Row key={s.id} ctx={ctx} s={s} choose={choose} />
        ))}
    </>
  );
}
