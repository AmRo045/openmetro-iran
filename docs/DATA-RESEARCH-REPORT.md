# Tehran network review · 23 December 2026

This snapshot models ordinary passenger connectivity. The [operator portal](https://metro.tehran.ir/) was unreachable from this environment. No official feed, up-to-the-minute closures, signed coordinates or field survey could be verified. The operational baseline therefore combines mapped routes, public passenger lists and selected opening reports. Check the operator before a critical trip.

## Evidence by service

[OpenStreetMap's Tehran index](https://wiki.openstreetmap.org/wiki/Tehran/Tehran_Metro) led to network relation 21175029 and route masters. Summary counts on the wiki lag individual relations. We inspected ordered stop members and rail ways directly, skipping inactive and platform ways. The right column links to the passenger guide used for order and service checks, including reverse direction when listed that way.

| Line | Stops counted once on that line | Mapped routes and versions | Passenger check |
|---|---:|---|---|
| 1 | 32 | [19967673 v9](https://www.openstreetmap.org/relation/19967673) and [6151834 v22](https://www.openstreetmap.org/relation/6151834) | [Tajrish–Kahrizak, Shahed–Parand](https://metto.ir/tehran/lines/1) |
| 2 | 22 | [2431321 v51](https://www.openstreetmap.org/relation/2431321) | [Sadeghiyeh–Farhangsara](https://metto.ir/tehran/lines/2) |
| 3 | 25 | [5366249 v48](https://www.openstreetmap.org/relation/5366249) | [Ghaem–Azadegan](https://metto.ir/tehran/lines/3) |
| 4 | 22 | [443307 v59](https://www.openstreetmap.org/relation/443307) and [7683584 v6](https://www.openstreetmap.org/relation/7683584) | [Jafari–Kolahdooz, Bimeh–Mehrabad](https://metto.ir/tehran/lines/4) |
| 5 | 13 | [443301 v82](https://www.openstreetmap.org/relation/443301) | [Sadeghiyeh–Golshahr–Hashtgerd](https://metto.ir/tehran/lines/5) |
| 6 | 26 | [5697303 v58](https://www.openstreetmap.org/relation/5697303) | [Kouhsar–Dowlat Abad](https://metto.ir/tehran/lines/6) |
| 7 | 22 | [7429356 v46](https://www.openstreetmap.org/relation/7429356) | [Ketab–Takhti](https://metto.ir/tehran/lines/7) |

The 162 line memberships include 17 two-line interchanges, giving 145 station complexes. Three additional within-line junction occurrences bring the service stop total to 165. Subtract the ten service starts to get 155 bidirectional segments. These conventions explain differences from counts that include platforms or lines separately.

## Decisions at ambiguous locations

- [Takhti opening coverage](https://www.magiran.com/article/4681425) reports the opening the previous day in the 23 Ordibehesht 1405 edition. The date recorded is 12 May 2026. [Sarbaz-e Vatan coverage](https://nournews.ir/fa/news/268656/ایستگاه-متروی-سرباز-وطن-افتتاح) and both route sources support its position between Bahar and Imam Hossein.
- [Tasnim, 5 Mehr 1405](https://www.tasnimnews.ir/fa/news/1405/07/05/3707541/) described readiness at 17 Shahrivar. That does not establish passenger transfers. Neither Line 6 list above includes the stop. Keep Line 7 only until service is confirmed.
- [UrbanRail](https://urbanrail.net/as/ir/tehr/tehran.htm) provides historical opening milestones. Its Line 4 Kashani entry conflicts with the two current lists. Keep Kashani on Line 6 only, with Line 4 ending at Jafari. Proposed southern Rey and eastern Line 2 extensions, Eslamshahr and the university extension lack confirmed service in these lists. No speculative stop coordinates were supplied.
- The Line 5 route relation includes the western continuation and a mapping note about separating it. Model a conservative change at Golshahr. The Shahed and Bimeh shuttles are also separate. This cannot tell whether a particular departure runs through or skips stops.
- The two Eram platform points are about 354 m apart. We retain both. The Line 4 anchor and the Line 5 stop are linked logically. No accessible walking path or walking time is asserted. Garmdarreh moved substantially relative to the historical file. The [Fakhrizadeh stop](https://www.openstreetmap.org/node/11737927452) differs from a secondary published coordinate for Mammut. These three complexes are flagged for local checks.
- Reference colors are stored per line from OSM. Display colors adjust saturation and contrast. English names are search-friendly transliterations and common forms, without a claim of official spelling.

## Scope of verification

142 records carry cross-checked status for identity and service membership. Three are flagged for review. All 145 anchors come from OSM stop nodes. No historical coordinate was used as the new source. Repetition in different guides is not proof of independent geographic verification. No station was field surveyed. Every station links to named evidence in [network.json](../data/networks/tehran/network.json). The checked date is the review date, distinct from the map snapshot and an opening date.

The [Overpass](https://overpass.private.coffee/api/interpreter) response for station areas carried base time 2026-07-24T11:04:51Z. We checked matched station names, proximity, relations and stop membership, and deduplicated entrances by node ID. This yielded 259 mapped entries across 145 complexes. Only 14 stations and 35 entrance nodes have direct wheelchair tags. A station tag is never inferred from an entrance tag. Missing names remain null. Coverage does not establish that every entrance is open or that any particular journey is step-free.

There are 52 historical opening dates and 93 nulls. Treat the dates as reported milestones pending primary confirmation. Where an interchange opened in stages a single date cannot describe both lines. No departure schedule or journey duration was derived.
