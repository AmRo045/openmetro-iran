"""Replay the frozen R01 migration into a NEW sibling directory.
Run with Python 3.10+ and UTF-8. Never use against a newly downloaded route
without reviewing each stop in order and rechecking the station assignments.
The original file is used only for the crosswalk. All other data are rebuilt
from the frozen OpenStreetMap extracts and the cited editorial decisions.
"""

import json, re, math, heapq, collections, pathlib, csv, glob

base = pathlib.Path(__file__).resolve().parents[2]
ref = base / "reference"
out = base / "replay"
out.mkdir(exist_ok=False)
root = out / "tehran"


def save(key, x):
    p = root / (key + ".json")
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(json.dumps(x, ensure_ascii=False, indent=2) + "\n")


day = "2026-12-23"
refs = {}


def src(id, url, name):
    refs[id] = dict(url=url, title=name, checked=day)
    return id


src("history", "https://urbanrail.net/as/ir/tehr/tehran.htm", "UrbanRail • chronology")
src("takhti", "https://www.magiran.com/article/4681425", "Kayhan • Takhti opening")
src(
    "sarbaz",
    "https://nournews.ir/fa/news/268656/ایستگاه-متروی-سرباز-وطن-افتتاح",
    "NourNews • Sarbaz",
)
ids = {
    "1": "tajrish gheytariyeh sadr gholhak shariati mirdamad haghani hemmat mosalla beheshti mofatteh haft-tir taleghani dowlat sadi imam-khomeini khordad khayyam mohammadiyeh shoush south-terminal bokharaei ali-abad javanmard rey palayeshgah shahed haram kahrizak",
    "1a": "shahed aftab ika parand",
    "2": "sadeghiyeh tarasht sharif shademan navvab horr imam-ali hassan-abad imam-khomeini mellat baharestan shemiran imam-hossein madani sabalan fadak janbazan sarsabz elm-o-sanat bagheri tehranpars farhangsara",
    "3": "ghaem mahallati aghdasiyeh nobonyad hossein-abad heravi zeynoddin ansari sayyad ghodousi sohrevardi beheshti mirza-shirazi jahad vali-asr teatr moniriyeh mahdiyeh rah-ahan javadiyeh zamzam shahrak-shariati abdol-abad nemat-abad azadegan",
    "4": "jafari eram ekbatan bimeh azadi moein habibollah shademan towhid enghelab teatr ferdowsi dowlat shemiran shohada sina pirouzi nabard havayi kolahdooz",
    "4a": "bimeh mehrabad-12 mehrabad-46",
    "5": "hashtgerd fakhrizadeh golshahr mohammad-shahr karaj atmosfer garmdarreh vardavard iran-khodro chitgar azadi-stadium eram sadeghiyeh",
    "6": "kouhsar kan shahran ziba kashani sattari ashrafi yadegar marzdaran azmayesh modarres kargar laleh vali-asr maryam haft-tir bahar sarbaz imam-hossein shohada amirkabir khorasan rezaei besat kianshahr dowlat-abad",
    "7": "ketab dadman sanat milad goftegou modarres salamat towhid navvab roudaki komeyl beryanak helal mahdiyeh mohammadiyeh molavi ghiyam shahrivar doulab ahang basij takhti",
}
# Station-specific editorial choices and common search forms, independent of legacy rights
aliases = {
    "gheytariyeh": "Gheitarieh|Gheitariyeh",
    "dowlat": "Darvazeh Dolat",
    "ghaem": "Qaem|قائم",
    "imam-khomeini": "Imam Khomeini",
    "sadi": "Saadi",
    "khordad": "15 Khordad|۱۵ خرداد",
    "haft-tir": "Haft Tir|هفت تیر|۷ تیر|7 Tir",
    "vali-asr": "Valiasr|Vali Asr|ولیعصر",
    "shahrivar": "۱۷ شهریور|17 Shahrivar",
    "gholhak": "Qolhak",
    "haghani": "Haqqani",
    "shademan": "Shadman",
    "shariati": "Dr Shariati",
    "hashtgerd": "هشتگرد|Hashtgerd|مهستان",
    "fakhrizadeh": "ماموت|Mammut",
    "kouhsar": "کوهسار|Kouhsar",
    "ika": "IKA|IKIA|فرودگاه بین المللی امام خمینی",
    "aftab": "نمایشگاه شهر آفتاب",
    "sadeghiyeh": "تهران صادقیه|Sadeghieh",
    "rey": "Shahr Rey",
    "south-terminal": "ترمینال جنوب|South Terminal",
    "teatr": "Theater City|Theatre|Theatr Shahr",
    "rah-ahan": "Railway Station|Rah Ahan",
    "sharif": "Sharif University",
    "mehrabad-12": "مهرآباد ۱ و ۲|Mehrabad 1 2|THR",
    "mehrabad-46": "مهرآباد ۴ و ۶|Mehrabad 4 6|THR",
    "sarbaz": "سرباز",
    "maryam": "نجات اللهی|Nejatollahi",
    "imam-hossein": "Imam Hossein",
    "milad": "Milad Tower",
    "azadi-stadium": "Azadi Stadium",
    "azadi": "Azadi Square",
    "takhti": "Takhti Stadium",
    "modarres": "Tarbiat Modares",
}
fa = {
    "kouhsar": "شهید آرمان علی‌وردی (کوهسار)",
    "habibollah": "دکتر حبیب‌الله",
    "vali-asr": "میدان حضرت ولی‌عصر",
    "aftab": "نمایشگاه شهر آفتاب",
    "havayi": "نیروی هوایی",
    "ali-abad": "علی‌آباد",
    "hashtgerd": "شهید سپهبد قاسم سلیمانی",
    "garmdarreh": "گرم‌دره",
    "mohammad-shahr": "محمدشهر",
    "shahrivar": "شهدای هفده شهریور",
    "mehrabad-12": "فرودگاه مهرآباد، پایانه‌های ۱ و ۲",
    "mehrabad-46": "فرودگاه مهرآباد، پایانه‌های ۴ و ۶",
    "dowlat-abad": "شهدای دولت‌آباد",
}
en = {
    "kouhsar": "Shahid Arman Aliverdi (Kouhsar)",
    "ekbatan": "Shahrak-e Ekbatan",
    "azadi-stadium": "Azadi Stadium",
    "haft-tir": "Shohada-ye Haftom-e Tir",
    "habibollah": "Dr Habibollah",
    "rah-ahan": "Rah Ahan",
    "ika": "Imam Khomeini Airport",
    "imam-khomeini": "Imam Khomeini",
    "imam-hossein": "Imam Hossein",
    "aftab": "Shahr-e Aftab",
    "vali-asr": "Meydan-e Vali Asr",
    "south-terminal": "South Terminal",
    "sadi": "Saadi",
    "mirza-shirazi": "Mirza-ye Shirazi",
}
dates = dict(
    tajrish="2012-02-19",
    sadr="2010-07-31",
    gholhak="2009-05-31",
    kahrizak="2011-07-21",
    aftab="2016-04-18",
    ika="2017-08-07",
    parand="2023-11-30",
    farhangsara="2010-06-10",
    aghdasiyeh="2021-05-15",
    mahallati="2017-06-17",
    heravi="2017-02-04",
    sohrevardi="2016-08-08",
    ansari="2016-06-06",
    sayyad="2016-11-07",
    ghodousi="2016-09-14",
    bimeh="2016-03-15",
    jafari="2023-05-01",
    moein="2011-11-05",
    pirouzi="2012-01-09",
    nabard="2010-12-11",
    chitgar="2005-11-01",
    garmdarreh="2017-02-18",
    atmosfer="2006-11-13",
    fakhrizadeh="2023-09-23",
    hashtgerd="2019-12-31",
    kianshahr="2020-02-17",
    amirkabir="2020-12-17",
    marzdaran="2021-05-15",
    azmayesh="2021-06-17",
    rezaei="2021-10-11",
    bahar="2024-03-16",
    kashani="2024-03-16",
    kan="2024-03-16",
    khorasan="2025-03-16",
    maryam="2025-11-29",
    milad="2020-11-16",
    shahrivar="2022-06-11",
    ketab="2023-10-10",
    dadman="2023-03-18",
    goftegou="2022-03-16",
    ahang="2021-03-16",
    salamat="2021-06-17",
    molavi="2019-12-23",
    ghiyam="2021-03-04",
    doulab="2021-03-04",
    takhti="2026-05-12",
)
dates.update(
    {
        "mehrabad-12": "2016-03-15",
        "mehrabad-46": "2016-03-15",
        "iran-khodro": "2005-03-14",
        "mirza-shirazi": "2016-02-10",
        "hossein-abad": "2016-12-12",
        "nemat-abad": "2015-11-09",
    }
)
stations = {}
lines = {}
segments = {}
stops = {}
for k, i in zip(
    ids,
    [19967673, 6151834, 2431321, 5366249, 443307, 7683584, 443301, 5697303, 7429356],
):
    d = {
        x["id"]: x
        for x in json.load(open(ref / "osm" / (str(i) + ".json")))["elements"]
    }
    a = d[i]["members"]
    ns = [
        d[m["ref"]] for m in a if m["type"] == "node" and m["role"].startswith("stop")
    ]
    order = ids[k].split()
    assert len(ns) == len(order)
    l = k[0]
    osm = src(
        "osm-" + k,
        "https://www.openstreetmap.org/relation/" + str(i),
        "OSM r" + str(i) + " v" + str(d[i]["version"]),
    )
    check = src("check-" + l, "https://metto.ir/tehran/lines/" + l, "Metto • " + l)
    pos = lambda n: [d[n]["lon"], d[n]["lat"]]
    graph = collections.defaultdict(dict)
    for m in a:
        if m["type"] != "way" or m["role"] == "inactive":
            continue
        w = d[m["ref"]]
        if (
            w["tags"].get("public_transport") == "platform"
            or w["tags"].get("railway") == "platform"
        ):
            continue
        for x, y in zip(w["nodes"], w["nodes"][1:]):
            graph[x][y] = graph[y][x] = math.dist(pos(x), pos(y))

    def path(x, y):
        q = [(0, x, [])]
        seen = set()
        while q:
            cost, n, p = heapq.heappop(q)
            if n in seen:
                continue
            seen.add(n)
            p = p + [pos(n)]
            if n == y:
                return p
            for b, c in graph[n].items():
                heapq.heappush(q, (cost + c, b, p))
        raise ValueError((k, x, y))

    line = lines.setdefault(
        l,
        dict(
            id=l,
            number=int(l),
            fa="خط " + str(int(l)).translate(str.maketrans("1234567", "۱۲۳۴۵۶۷")),
            en="Line " + l,
            color=[
                "#e73339",
                "#1855ae",
                "#00a6cf",
                "#f4bd04",
                "#009756",
                "#ed569b",
                "#8739c4",
            ][int(l) - 1],
            referenceColor=d[i]["tags"]["colour"],
            status="open",
            services=[],
            sources=[check],
        ),
    )
    line["sources"].append(osm)
    for j, (s, n) in enumerate(zip(order, ns)):
        t = n["tags"]
        lon, lat = pos(n["id"])
        f = re.sub(r"ایستگاه مترو |\(.+?\)", "", t["name"]).strip()
        e = re.sub(" metro station", "", t["name:en"], flags=re.I)
        rec = stations.setdefault(
            s,
            dict(
                id=s,
                network="tehran",
                fa=fa.get(s, f),
                en=en.get(s, e),
                aliases=aliases.get(s, "").split("|") if s in aliases else [],
                lat=lat,
                lon=lon,
                status="open",
                opened=dates.get(s),
                accessibility=None,
                entrances=None,
                verification=(
                    "review"
                    if s in ["eram", "fakhrizadeh", "garmdarreh"]
                    else "cross-checked"
                ),
                checked=day,
                sources=[],
                osmNodes=[],
            ),
        )
        rec["osmNodes"].append(n["id"])
        rec["sources"] += [osm, check]
        if j:
            segments[order[j - 1] + "_" + s] = path(ns[j - 1]["id"], n["id"])
    for b, st in ([(k, order[2:]), ("5a", order[:3])] if k == "5" else [(k, order)]):
        line["services"].append(
            dict(
                id=b, status="open", stations=st, **({"branchOf": l} if b != l else {})
            )
        )
for s, r in stations.items():
    if s in dates:
        r["sources"].append("takhti" if s == "takhti" else "history")
    if s == "sarbaz":
        r["sources"].append(s)
    r["sources"] = list(dict.fromkeys(r["sources"]))
    save("stations/" + s, r)
for k, r in lines.items():
    save("lines/" + k, r)
    save(
        "geometry/" + k,
        {
            a + "_" + b: segments[a + "_" + b]
            for p in r["services"]
            for a, b in zip(p["stations"], p["stations"][1:])
        },
    )
save(
    "network",
    dict(
        id="tehran",
        fa="تهران",
        en="Tehran",
        checked=day,
        bounds=[50.56, 35.25, 51.75, 36.1],
        sources=refs,
    ),
)
print(len(stations), len(segments), sum(len(s) for s in segments.values()))
legacy = json.load(open(ref / "metro.json"))
with open(out / "crosswalk.csv", "w", newline="") as f:
    out = csv.writer(f)
    out.writerow(["line", "old_row", "id", "original_fa", "current_fa", "change_m"])
    for line in legacy:
        l = str(line["id"])
        seq = ids[l].split()
        if l in ("1", "2", "3", "4", "6", "7"):
            seq.reverse()
        if l == "5":
            seq = seq[2:]
        if l == "4":
            seq = seq[:-1]
        if l == "6":
            seq = [
                s
                for s in seq
                if s
                not in "kouhsar kan shahran ziba kashani kargar laleh maryam bahar sarbaz khorasan".split()
            ]
        if l == "7":
            seq = [
                s for s in seq if s not in ["ketab", "dadman", "shahrivar", "takhti"]
            ]
        assert len(line["stations"]) == len(seq)
        for j, (a, b) in enumerate(zip(line["stations"], seq)):
            c = a["location"]
            r = stations[b]
            distance = round(
                111200
                * math.hypot(
                    (c["longitude"] - r["lon"]) * 0.812, c["latitude"] - r["lat"]
                )
            )
            out.writerow([l, j + 1, b, a["nameFa"], r["fa"], distance])
            if distance > 250:
                print(l, a["nameFa"], b, distance)

root = str(root) + "/"


def load(f):
    return json.load(open(f))


st = {s["id"]: s for s in map(load, glob.glob(root + "stations/*"))}
raw = load(ref / "osm" / "areas.json")["elements"]
nodes = {a["id"]: a for a in raw if a["type"] == "node"}
rels = [a for a in raw if a["type"] == "relation"]


def members(r, tag):
    return [
        nodes[m["ref"]]
        for m in r["members"]
        if m["type"] == "node"
        and m["ref"] in nodes
        and nodes[m["ref"]].get("tags", {}).get("railway") == tag
    ]


def dist(a, b):
    return round(
        math.hypot((a["lat"] - b["lat"]) * 111200, (a["lon"] - b["lon"]) * 90500)
    )


def import_areas():
    net = load(root + "network.json")
    used = set()
    for r in rels:
        entrances = members(r, "subway_entrance")
        if not entrances:
            continue
        anchor = (members(r, "station") + members(r, "stop"))[0]
        stop = min(st.values(), key=lambda x: dist(anchor, x))
        assert dist(anchor, stop) < 100 or stop["id"] == "eram"
        for x in entrances:
            assert dist(x, stop) < 400
        area = "area-" + str(r["id"])
        net["sources"][area] = dict(
            title="OSM • " + str(r["id"]),
            url="https://www.openstreetmap.org/relation/" + str(r["id"]),
            checked="2026-12-23",
        )
        stop["sources"].append(area)
        if stop["entrances"] is None:
            stop["entrances"] = []
        for x in entrances:
            i = x["id"]
            if i in used:
                assert any(e["node"] == i for e in stop["entrances"])
                continue
            used.add(i)
            t = x["tags"]
            english = {
                3086587329: "Lift towards Sadeghiyeh",
                3086587330: "Lift towards Imam Khomeini",
                11263799078: "Meydan-e Ketab",
            }
            stop["entrances"].append(
                dict(
                    node=i,
                    lat=x["lat"],
                    lon=x["lon"],
                    fa=t.get("name") or None,
                    en=(t.get("name:en", english.get(i)) or "").lstrip("ُ") or None,
                    accessibility=t.get("wheelchair"),
                )
            )
        for x in members(r, "station"):
            if "wheelchair" in x["tags"] and "مترو" in x["tags"].get("name", ""):
                stop["accessibility"] = x["tags"]["wheelchair"]
    for x in list(st.values()) + [net]:
        with open(
            root + ("network" if x is net else "stations/" + x["id"]) + ".json", "w"
        ) as f:
            json.dump(x, f, ensure_ascii=False, indent=2)
            f.write("\n")
    print(
        len(used),
        sum(bool(s["entrances"]) for s in st.values()),
        sum(bool(s["accessibility"]) for s in st.values()),
        sum(
            bool(e["accessibility"]) for s in st.values() for e in s["entrances"] or []
        ),
    )
    print([s["id"] for s in st.values() if not s["entrances"]])
    print(
        [
            (e["fa"], e["en"])
            for s in st.values()
            for e in s["entrances"] or []
            if not e["fa"] or not e["en"]
        ]
    )


import_areas()
