import { useEffectEvent, useEffect, useMemo, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowUpDown,
  ChevronDown,
  ChevronUp,
  CodeXml,
  Database,
  Expand,
  Globe2,
  Layers,
  LocateFixed,
  MapPin,
  Minus,
  Moon,
  Navigation,
  Plus,
  Route,
  Share2,
  Sun,
  TrainFront,
  X,
  ArrowRight,
  ArrowLeft,
  PenLine,
  ArrowUpRight,
  Maximize2,
} from "lucide-react";
import type { Dataset, Station, Location } from "./model.ts";
import { route, legs, encode, decode, distance, type Selection, type View } from "./core.ts";
import { MetroMap, fitView, home, move, type Lang } from "./map.tsx";
import {
  Badge,
  DataPanel,
  Editor,
  Finder,
  Row,
  Direct,
  Issue,
  repoUrl,
  copy,
  statusLabel,
} from "./ui.tsx";
import "./styles.css";
type Panel = "station" | "line" | "route" | "data" | "edit" | "nearby" | "community";
function readPref(k: string) {
  try {
    return localStorage.getItem("om-" + k);
  } catch {
    return null;
  }
}
function savePref(k: string, v: string) {
  try {
    localStorage.setItem("om-" + k, v);
  } catch {
    /* private mode */
  }
}
function panelFor(s: Selection): Panel | undefined {
  return s.station ? "station" : s.line ? "line" : s.from || s.to ? "route" : undefined;
}
function App({ d }: { d: Dataset }) {
  const [lang, language] = useState<Lang>(readPref("lang") === "en" ? "en" : "fa"),
    rtl = lang === "fa",
    t = (fa: string, en: string) => (rtl ? fa : en),
    num = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: 2 });
  const [dark, theme] = useState(readPref("theme") === "dark"),
    [city, setCity] = useState(false);
  const [sel, set] = useState<Selection>(() => decode(location.hash, d)),
    [panel, open] = useState<Panel | undefined>(panelFor(sel)),
    [collapsed, fold] = useState(false);
  const [size, resize] = useState({ w: innerWidth, h: innerHeight - 68 }),
    [view, pan] = useState<View>(() => sel.view ?? home(d, size));
  const [message, notify] = useState(""),
    [here, gps] = useState<Location>(),
    [busy, wait] = useState(false);
  const [draft, place] = useState<Location>(view),
    [editing, editId] = useState<string>();
  const root = useRef<HTMLElement>(null),
    drawer = useRef<HTMLDivElement>(null);
  const ctx = { t, lang, d, num, notify };
  const station = sel.station ? d.stations[sel.station] : undefined,
    line = sel.line ? d.lines[sel.line] : undefined;
  const from = sel.from ? d.stations[sel.from] : undefined,
    to = sel.to ? d.stations[sel.to] : undefined;
  const trip = useMemo(
    () => (from && to ? route(d, from.id, to.id, !!sel.few) : null),
    [from, to, sel.few, d],
  );
  const alternative = useMemo(
    () => (from && to ? route(d, from.id, to.id, !sel.few) : null),
    [from, to, sel.few, d],
  );
  const activePanel = !!panel && !collapsed;
  const all = Object.values(d.stations);
  function focus(s: Selection) {
    if (s.station) pan(fitView([d.stations[s.station]], size, true, rtl, 14.4));
    else if (s.line)
      pan(
        fitView(
          d.lines[s.line].services.flatMap((r) => r.stations.map((id) => d.stations[id])),
          size,
          true,
          rtl,
        ),
      );
    else if (s.from && s.to) {
      const path = route(d, s.from, s.to, !!s.few);
      if (path)
        pan(fitView([d.stations[s.from], ...path.steps.map((e) => d.stations[e.to])], size, true, rtl));
    } else if (s.from || s.to) pan(fitView([d.stations[(s.from ?? s.to)!]], size, true, rtl, 13));
  }
  function show(s: Selection, p?: Panel) {
    set(s);
    open(p ?? panelFor(s));
    fold(false);
    focus(s);
  }
  const choose = (s: Station) => show({ station: s.id });
  const selectLine = (id: string) => show({ line: id });
  function dismiss() {
    show({});
  }
  function reset() {
    dismiss();
    pan(home(d, size));
  }
  function editor(s?: Station) {
    editId(s?.id);
    show({}, "edit");
    const point = s ?? view;
    place(point);
    pan(fitView([point], size, true, rtl, s ? 15 : view.zoom));
  }
  function plan(f?: string, g?: string, few = sel.few) {
    show({ from: f, to: g, few }, "route");
  }
  function pick(s: Station) {
    if (panel === "route" && (!from || !to) && s.status === "open")
      plan(from?.id ?? s.id, from ? s.id : to?.id);
    else choose(s);
  }
  function share() {
    copy(location.href.split("#")[0] + encode({ ...sel, view: panelFor(sel) ? undefined : view }), ctx);
  }
  function locate() {
    if (!navigator.geolocation) {
      notify(t("مکان‌یابی در دسترس نیست", "Location unavailable"));
      return;
    }
    wait(true);
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const a = { lat: p.coords.latitude, lon: p.coords.longitude };
        wait(false);
        gps(a);
        show({}, "nearby");
        const nearest = nearby(a);
        pan(fitView(distance(a, nearest[0]) > 100 ? nearest : [a, ...nearest], size, true, rtl));
      },
      (e) => {
        wait(false);
        notify(
          e.code === 1
            ? t("اجازه دسترسی به موقعیت داده نشد", "Location permission denied")
            : t("دریافت موقعیت ممکن نشد", "Unable to locate you"),
        );
      },
      { timeout: 10000 },
    );
  }
  function nearby(a: Location) {
    return all
      .filter((s) => d.graph[s.id]?.length)
      .sort((x, y) => distance(a, x) - distance(a, y))
      .slice(0, 5);
  }
  useEffect(() => {
    const observer = new ResizeObserver(([e]) =>
      resize({ w: e.contentRect.width, h: e.contentRect.height }),
    );
    observer.observe(root.current!);
    return () => observer.disconnect();
  }, []);
  const refit = useEffectEvent(() => {
    if (!sel.view) {
      if (panelFor(sel)) focus(sel);
      else if (!panel) pan(home(d, size));
    }
  });
  useEffect(() => {
    if (size.w > 0) refit();
  }, [size]);
  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = rtl ? "rtl" : "ltr";
    document.documentElement.dataset.theme = dark ? "dark" : "light";
    document.title = (rtl ? "مترو تهران" : "Tehran Metro") + " · OpenMetro Iran";
    savePref("lang", lang);
    savePref("theme", dark ? "dark" : "light");
  }, [lang, rtl, dark]);
  useEffect(() => {
    if (editing) drawer.current?.scrollTo(0, 0);
  }, [editing]);
  useEffect(() => {
    if (message) {
      const tid = setTimeout(() => notify(""), 3800);
      return () => clearTimeout(tid);
    }
  }, [message]);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (panel) dismiss();
        else reset();
      }
      if (e.key === "/" && !["INPUT", "TEXTAREA"].includes(document.activeElement?.tagName ?? "")) {
        e.preventDefault();
        document.querySelector<HTMLInputElement>(".primarySearch input")?.focus();
      }
    };
    function restore() {
      const s = decode(location.hash, d);
      show(s);
      if (s.view) pan(s.view);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("hashchange", restore);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("hashchange", restore);
    };
  });
  useEffect(() => {
    const id = requestAnimationFrame(() => history.replaceState(null, "", encode({ ...sel, view })));
    return () => cancelAnimationFrame(id);
  }, [sel, view]);
  const title =
    panel === "route"
      ? t("مسیریابی", "Plan a journey")
      : panel === "data"
        ? t("داده‌های باز", "Open data")
        : panel === "nearby"
          ? t("ایستگاه‌های نزدیک", "Nearby stations")
          : panel === "edit"
            ? t("پیشنهاد تغییر", "Suggest a change")
            : panel === "community"
              ? t("مشارکت", "Contribute")
              : (station?.[lang] ?? line?.[lang]);
  const unknown = t("نامشخص", "Unknown");
  const next = rtl ? <ArrowLeft size={16} /> : <ArrowRight size={16} />;
  const fitAll = () => pan(fitView(all, size, activePanel, rtl));
  const mode = t("نقشه شهر", "City map");
  return (
    <div className="app">
      <header>
        <button type="button" className="brand" dir="ltr" onClick={reset}>
          <img src="./mark.svg" width="36" height="36" alt="" />
          OpenMetro<span>Iran</span>
        </button>
        <span className="separator" />
        <span className="tehran">
          <TrainFront size={18} />
          {t("مترو تهران", "Tehran Metro")}
        </span>
        <div className="grow" />
        <button
          type="button"
          className="nav"
          title={t("داده‌های باز", "Open data")}
          aria-label={t("داده‌های باز", "Open data")}
          onClick={() => show({}, "data")}
        >
          <Database />
          <span>{t("داده‌های باز", "Open data")}</span>
        </button>
        <button
          type="button"
          className="nav"
          title="GitHub"
          aria-label="GitHub"
          onClick={() => show({}, "community")}
        >
          <CodeXml />
          <span>{t("مشارکت", "Contribute")}</span>
        </button>
        <span className="separator" />
        <button type="button" title={t("تغییر پوسته", "Toggle theme")} onClick={() => theme(!dark)}>
          {dark ? <Sun /> : <Moon />}
        </button>
        <button
          type="button"
          className="language"
          title={t("English", "فارسی")}
          onClick={() => {
            language(rtl ? "en" : "fa");
            if (activePanel && size.w >= 760 && panel !== "data" && panel !== "community")
              pan(move(view, rtl ? 363 : -363, 0));
          }}
        >
          <Globe2 />
          {t("EN", "فا")}
        </button>
      </header>
      <main ref={root} className={(panel ? "hasPanel " : "") + (collapsed ? "collapsed " : "")}>
        <MetroMap
          d={d}
          lang={lang}
          size={size}
          view={view}
          setView={pan}
          city={city}
          panelOpen={activePanel}
          fail={() => {
            setCity(false);
            notify(
              t(
                "نقشه شهر در دسترس نیست. نقشه مترو فعال است.",
                "City map unavailable. Showing the metro map.",
              ),
            );
          }}
          pick={pick}
          station={station?.id}
          line={line?.id}
          trip={trip}
          draft={panel === "edit" ? draft : undefined}
          place={panel === "edit" ? place : undefined}
          here={here}
        />
        <div className="searchbar">
          <Finder
            ctx={ctx}
            label={t("جستجوی ایستگاه یا خط", "Search stations or lines")}
            main
            select={pick}
          />
          <button
            type="button"
            className="solid routeBtn"
            aria-label={t("مسیریابی", "Directions")}
            onClick={() => {
              if (panel === "route") dismiss();
              else plan(station?.status === "open" ? station.id : undefined);
            }}
          >
            <Route size={20} />
            <span>{t("مسیریابی", "Directions")}</span>
          </button>
        </div>
        <button
          type="button"
          className="mode box"
          title={mode}
          aria-label={mode}
          aria-pressed={city}
          onClick={() => setCity(!city)}
        >
          <Layers size={19} />
          <span>{city ? t("فقط مترو", "Metro only") : mode}</span>
        </button>
        <div className="controls">
          <button
            type="button"
            className="box locate"
            title={t("ایستگاه‌های نزدیک", "Nearby stations")}
            disabled={busy}
            onClick={locate}
          >
            <LocateFixed />
          </button>
          <div className="box zoom">
            <button
              type="button"
              title={t("بزرگ‌نمایی", "Zoom in")}
              onClick={() => pan(move(view, 0, 0, 0.7))}
            >
              <Plus />
            </button>
            <button
              type="button"
              title={t("کوچک‌نمایی", "Zoom out")}
              onClick={() => pan(move(view, 0, 0, -0.7))}
            >
              <Minus />
            </button>
            <button type="button" title={t("نمای کل شبکه", "Fit network")} onClick={fitAll}>
              <Expand size={18} />
            </button>
          </div>
        </div>
        <div className="palette box" dir="ltr">
          <button
            type="button"
            dir={rtl ? "rtl" : "ltr"}
            className={"all " + (!line ? "chosen" : "")}
            onClick={reset}
          >
            {t("همه خطوط", "All lines")}
          </button>
          {Object.values(d.lines).map((l) => (
            <button
              type="button"
              key={l.id}
              aria-label={l[lang]}
              aria-pressed={l === line}
              onClick={() => (line === l ? reset() : selectLine(l.id))}
            >
              <Badge ctx={ctx} id={l.id} />
            </button>
          ))}
        </div>
        {panel && (
          <aside key={panel + ":" + (station?.id ?? line?.id ?? "")} className="box" aria-label={title}>
            <div className="panelHead">
              {line && <Badge id={line.id} ctx={ctx} />}
              <h2 className="grow">{title}</h2>
              {["station", "line", "route"].includes(panel) && (
                <button type="button" title={t("اشتراک‌گذاری", "Share")} onClick={share}>
                  <Share2 size={17} />
                </button>
              )}
              <button
                type="button"
                title={t("تغییر اندازه", "Resize panel")}
                onClick={() => fold(!collapsed)}
              >
                {collapsed ? <ChevronUp /> : <ChevronDown />}
              </button>
              <button type="button" title={t("بستن", "Close panel")} onClick={dismiss}>
                <X />
              </button>
            </div>
            <div ref={drawer} className="panelBody" hidden={collapsed}>
              {station && (
                <>
                  <p className="alt">
                    <bdi>{station[rtl ? "en" : "fa"]}</bdi>
                  </p>
                  <div className="meta">
                    <span className={station.status === "open" ? "online" : ""}>
                      {statusLabel(station.status, t)}
                    </span>
                    {d.interchanges.includes(station.id) && t("ایستگاه تقاطعی", "Interchange")}
                  </div>
                  {d.members[station.id].map((i) => (
                    <button type="button" key={i} className="row" onClick={() => selectLine(i)}>
                      <Badge ctx={ctx} id={i} />
                      <span className="grow">{d.lines[i][lang]}</span>
                      {next}
                    </button>
                  ))}
                  {station.status === "open" && (
                    <div className="actions journey">
                      <button type="button" onClick={() => plan(station.id)}>
                        <Route size={16} />
                        {t("مبدأ", "Start here")}
                      </button>
                      <button type="button" onClick={() => plan(undefined, station.id)}>
                        <Navigation size={16} />
                        {t("مقصد", "Go here")}
                      </button>
                    </div>
                  )}
                  <a
                    className="link"
                    dir="ltr"
                    href={
                      "https://www.openstreetmap.org/?mlat=" +
                      station.lat +
                      "&mlon=" +
                      station.lon +
                      "#map=17/" +
                      station.lat +
                      "/" +
                      station.lon
                    }
                    target="_blank"
                    rel="noreferrer"
                  >
                    <MapPin size={16} />
                    {station.lat.toFixed(5)}, {station.lon.toFixed(5)} <ArrowUpRight size={16} />
                  </a>
                  <dl>
                    {[
                      [t("تاریخ افتتاح", "Opened"), station.opened ?? unknown],
                      [
                        t("ویلچر طبق OSM", "Wheelchair per OSM"),
                        station.accessibility
                          ? {
                              yes: t("دارد", "Yes"),
                              no: t("ندارد", "No"),
                              limited: t("محدود", "Limited"),
                            }[station.accessibility]
                          : unknown,
                      ],
                      [t("آخرین بررسی", "Reviewed"), station.checked],
                    ].map(([key, v]) => (
                      <div key={key}>
                        <dt>{key}</dt>
                        <dd>
                          <bdi>{v}</bdi>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <details>
                    <summary>
                      {t("ورودی‌های ثبت‌شده", "Mapped entrances")} ·{" "}
                      {station.entrances ? num(station.entrances.length) : unknown}
                    </summary>
                    <p>
                      {t(
                        "منبع مشارکتی، ژوئیهٔ ۲۰۲۶. ممکن است ورودی‌ها یا امکانات تغییر کرده باشند.",
                        "Community records, July 2026. Access and entrances may have changed.",
                      )}
                    </p>
                    {station.entrances?.length ? (
                      <button
                        type="button"
                        className="outline wide"
                        onClick={() =>
                          pan(fitView([station, ...(station.entrances ?? [])], size, true, rtl, 18))
                        }
                      >
                        <Maximize2 size={16} />
                        {t("نمای نزدیک ورودی‌ها", "Zoom to entrances")}
                      </button>
                    ) : null}
                    {station.entrances?.map((e, i) => (
                      <a
                        key={e.node ?? e.lat + "-" + e.lon}
                        href={
                          "https://www.openstreetmap.org/?mlat=" +
                          e.lat +
                          "&mlon=" +
                          e.lon +
                          "#map=19/" +
                          e.lat +
                          "/" +
                          e.lon
                        }
                        target="_blank"
                        rel="noreferrer"
                        className="link"
                      >
                        <MapPin size={14} />
                        {e[lang] ?? t("ورودی بدون نام", "Unnamed entrance") + " " + num(i + 1)}
                        {e.accessibility && (
                          <small>
                            {" "}
                            · {t("ویلچر", "Wheelchair")}{" "}
                            {
                              {
                                yes: t("دارد", "Yes"),
                                limited: t("محدود", "Limited"),
                                no: t("ندارد", "No"),
                              }[e.accessibility]
                            }
                          </small>
                        )}
                      </a>
                    ))}
                  </details>
                  <details>
                    <summary>
                      {station.verification === "cross-checked"
                        ? t("منابع • تطبیق فهرست ایستگاه‌ها", "Sources • Stop list cross-checked")
                        : t("منابع • نیازمند بررسی", "Sources • Review needed")}
                    </summary>
                    {station.sources.map((k) => (
                      <a
                        key={k}
                        href={d.network.sources[k].url}
                        target="_blank"
                        rel="noreferrer"
                        className="link"
                      >
                        {d.network.sources[k].title}
                        <ArrowUpRight size={14} />
                      </a>
                    ))}
                    {station.osmNodes?.map((i) => (
                      <a
                        className="link"
                        key={i}
                        href={"https://www.openstreetmap.org/node/" + i}
                        target="_blank"
                        rel="noreferrer"
                      >
                        OSM #{i}
                      </a>
                    ))}
                  </details>
                  <button type="button" className="outline wide" onClick={() => editor(station)}>
                    <PenLine size={16} />
                    {t("پیشنهاد اصلاح", "Suggest correction")}
                  </button>
                  <Direct ctx={ctx} dir="stations" id={station.id} />
                  <Issue
                    ctx={ctx}
                    kind="station"
                    title={"[Station] " + station.en}
                    body={station.id + " • " + station.fa + " " + station.lat + ", " + station.lon}
                  />
                </>
              )}
              {line && (
                <>
                  <p>
                    {num(new Set(line.services.flatMap((r) => r.stations)).size)}{" "}
                    {t("ایستگاه", "stations")} ·{" "}
                    {num(d.interchanges.filter((i) => d.members[i].includes(line.id)).length)}{" "}
                    {t("تقاطع", "interchanges")}
                  </p>
                  <button type="button" className="outline wide" onClick={() => focus(sel)}>
                    <Maximize2 size={16} />
                    {t("نمای کامل خط", "Fit line")}
                  </button>
                  {line.services.map((r) => (
                    <div key={r.id} className="section">
                      <h3>{r.branchOf ? t("انشعاب", "Branch") : t("مسیر اصلی", "Main service")}</h3>
                      <p>
                        {d.stations[r.stations[0]][lang]} ↔ {d.stations[r.stations.at(-1)!][lang]} ·{" "}
                        {statusLabel(r.status, t)}
                      </p>
                      {r.stations.map((id, j) => (
                        <button
                          type="button"
                          className="row"
                          key={id}
                          onClick={() => choose(d.stations[id])}
                        >
                          <small className="order">{num(j + 1)}</small>
                          <span className="grow">{d.stations[id][lang]}</span>
                          {d.members[id]
                            .filter((i) => i !== line.id)
                            .map((i) => (
                              <Badge key={i} ctx={ctx} id={i} />
                            ))}
                        </button>
                      ))}
                    </div>
                  ))}
                  <Direct ctx={ctx} dir="lines" id={line.id} />
                  <Issue ctx={ctx} kind="connectivity" title={"[Line] " + line.en} />
                </>
              )}
              {panel === "route" && (
                <>
                  <div className="fields">
                    <div className="grow grid gap-2">
                      <Finder
                        ctx={ctx}
                        label={t("انتخاب مبدأ", "Origin")}
                        value={from}
                        select={(s) => plan(s.id, to?.id)}
                      />
                      <Finder
                        ctx={ctx}
                        label={t("انتخاب مقصد", "Destination")}
                        value={to}
                        select={(s) => plan(from?.id, s.id)}
                      />
                    </div>
                    <button
                      type="button"
                      title={t("جابجایی", "Reverse journey")}
                      onClick={() => plan(to?.id, from?.id)}
                    >
                      <ArrowUpDown />
                    </button>
                  </div>
                  <div className="switch">
                    {[false, true].map((f) => (
                      <button
                        type="button"
                        key={String(f)}
                        aria-pressed={!!sel.few === f}
                        onClick={() => plan(from?.id, to?.id, f)}
                      >
                        {f ? t("کمترین تعویض", "Fewest transfers") : t("کمترین توقف", "Fewest stops")}
                      </button>
                    ))}
                  </div>
                  {trip?.steps.length ? (
                    <>
                      <h3 className="summary">
                        {num(trip.steps.length)} {t("توقف", "stops")} · {num(trip.changes)}{" "}
                        {t("تعویض قطار", trip.changes === 1 ? "transfer" : "transfers")}
                      </h3>
                      {alternative &&
                        (alternative.steps.length !== trip.steps.length ||
                          alternative.changes !== trip.changes) && (
                          <button
                            type="button"
                            className="link"
                            onClick={() => plan(from?.id, to?.id, !sel.few)}
                          >
                            {t("مسیر دیگر", "Alternative")} · {num(alternative.steps.length)}{" "}
                            {t("توقف", "stops")} · {num(alternative.changes)} {t("تعویض", "transfers")}
                          </button>
                        )}
                      {legs(trip).map(({ start, via }, i) => (
                        <div
                          className="leg"
                          key={start}
                          style={{ borderColor: d.lines[via[0].line].color }}
                        >
                          <small>{i ? t("تعویض قطار در", "Change at") : t("حرکت از", "Board at")}</small>
                          <h3>
                            <Badge ctx={ctx} id={via[0].line} />
                            {d.stations[start][lang]}
                          </h3>
                          <p>
                            {t("به سمت", "Towards")} {d.stations[via[0].direction][lang]}
                          </p>
                          <details>
                            <summary>
                              {num(via.length)} {t("توقف تا", "stops to")}{" "}
                              {d.stations[via.at(-1)!.to][lang]}
                            </summary>
                            {via.map((e) => (
                              <Row key={e.to} ctx={ctx} s={d.stations[e.to]} choose={choose} />
                            ))}
                          </details>
                        </div>
                      ))}
                      <p>
                        {t(
                          "برنامهٔ زمانی و وضعیت لحظه‌ای قطارها لحاظ نشده است.",
                          "No live service or timetable information.",
                        )}
                      </p>
                    </>
                  ) : (
                    <p>
                      {from && to
                        ? from === to
                          ? t("مبدأ و مقصد یکی است.", "Origin and destination match.")
                          : t("مسیری پیدا نشد", "No route found")
                        : t(
                            "نام ایستگاه را جستجو کنید یا روی نقشه بزنید.",
                            "Search for stations or tap them on the map.",
                          )}
                    </p>
                  )}
                </>
              )}
              {panel === "data" && (
                <DataPanel ctx={ctx} choose={choose} line={selectLine} edit={() => editor()} />
              )}
              {panel === "edit" && (
                <Editor
                  key={editing ?? "add"}
                  ctx={ctx}
                  station={editing ? d.stations[editing] : undefined}
                  point={draft}
                  place={place}
                  choose={editor}
                />
              )}
              {panel === "nearby" && here && (
                <>
                  <p>
                    {t(
                      "فاصله‌ها مستقیم هستند و مسیر پیاده را نشان نمی‌دهند.",
                      "Straight-line distances, independent of walking routes.",
                    )}
                  </p>
                  {nearby(here).map((s) => (
                    <Row
                      key={s.id}
                      ctx={ctx}
                      s={s}
                      choose={choose}
                      end={num(distance(s, here)) + " " + t("کیلومتر", "km")}
                    />
                  ))}
                </>
              )}
              {panel === "community" && (
                <>
                  <p>
                    {t(
                      "تغییرات بعد از بررسی نگه‌دارندگان منتشر می‌شوند. برای هر اصلاح، منبع ارائه دهید.",
                      "Proposals need maintainer review. Include evidence for factual changes.",
                    )}
                  </p>
                  <button type="button" className="solid wide" onClick={() => editor()}>
                    <PenLine size={16} />
                    {t("ویرایشگر نقشه", "Map editor")}
                  </button>
                  {repoUrl ? (
                    <>
                      <a className="link" href={repoUrl} target="_blank" rel="noreferrer">
                        GitHub · OpenMetro <ArrowUpRight size={16} />
                      </a>
                      <a
                        className="link"
                        href={repoUrl + "/issues/new/choose"}
                        target="_blank"
                        rel="noreferrer"
                      >
                        {t("گزارش مشکل", "Report an issue")}
                      </a>
                    </>
                  ) : (
                    <p>
                      {t(
                        "برای فعال شدن لینک‌ها، مخزن را در تنظیمات ساخت معرفی کنید. پیشنهادها را می‌توانید به‌صورت فایل ذخیره کنید.",
                        "Set VITE_REPOSITORY to enable GitHub links. Proposals can be downloaded locally.",
                      )}
                    </p>
                  )}
                  <button type="button" className="outline wide" onClick={() => show({}, "data")}>
                    <Database size={16} />
                    {t("مرور داده‌ها", "Browse data")}
                  </button>
                  <button type="button" className="link" onClick={share}>
                    <Share2 size={16} />
                    {t("اشتراک موقعیت نقشه", "Share map view")}
                  </button>
                </>
              )}
            </div>
          </aside>
        )}
        {message && (
          <div className="toast box" role="status">
            {message}
          </div>
        )}
      </main>
    </div>
  );
}
const root = createRoot(document.getElementById("root")!);
fetch("./data/metro.json")
  .then((r) => {
    if (!r.ok) throw Error();
    return r.json();
  })
  .then((data) => {
    if (!data?.stats?.stations) throw Error();
    root.render(<App d={data} />);
    if (import.meta.env.PROD && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("./sw.js", { updateViaCache: "none" })
        .then((reg) => {
          let notified = false;
          const update = () => {
            if (!notified && reg.active && reg.waiting && navigator.serviceWorker.controller) {
              notified = true;
              const notice = document.createElement("button");
              notice.className = "toast box";
              notice.textContent =
                document.documentElement.lang === "fa"
                  ? "نسخه جدید آماده است. همه زبانه‌ها را ببندید و دوباره باز کنید."
                  : "Update ready. Close all tabs and reopen.";
              notice.onclick = () => notice.remove();
              document.body.appendChild(notice);
            }
          };
          update();
          reg.addEventListener("updatefound", () =>
            reg.installing?.addEventListener("statechange", update),
          );
          setInterval(() => reg.update().catch(() => {}), 3600000);
        })
        .catch(() => console.warn("Offline cache unavailable"));
  })
  .catch(() =>
    root.render(
      <button type="button" style={{ margin: "30vh auto" }} onClick={() => location.reload()}>
        خطا در دریافت داده‌ها · Retry
      </button>,
    ),
  );
