# Attribution and release responsibilities

## Network database

© [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). The normalized network, adapted geometry, stops, entrances and derived database exports are distributed under [Open Database License 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Keep attribution visible on the map, in the data explorer, exports and downstream products. Retain the database notices. Offer the adapted database in machine-readable form under ODbL when publicly using it. The app supplies data/metro.json alongside CSV and GeoJSON. These are separate from the proposed application license.

The station and line files identify their sources in [network.json](../data/networks/tehran/network.json). [Research notes](DATA-RESEARCH-REPORT.md) link the route relations and independent checks. The original 2022 files were only used for audit and comparison. Geographic features and service geometry derive from OSM. Editorial transliterations, dates and checks use individual facts. No publisher map artwork, prose, logos, timetables, screenshot tiles or commercial geocoder data are included. The [OSM wiki](https://wiki.openstreetmap.org/wiki/Tehran/Tehran_Metro) was a discovery aid. The licensing of the underlying geographic database is distinct from the wiki's text license.

For the route material the retrieval pattern was https://www.openstreetmap.org/api/0.6/relation/{id}/full.json. Nine route responses were reduced to necessary OSM attributes. For entrances the following query returned an OSM base timestamp in July 2026. Data were checked on 23 December 2026.

~~~overpass
[out:json][timeout:50];
relation["public_transport"="stop_area"](35.34,50.65,36,51.57)->.a;
(.a;node(r.a)["railway"];);
out body;
~~~

The optional city layer requests only visible tiles from tile.openstreetmap.org on interaction. No offline bulk download or client-side SW tile cache is used. Retain browser caching and a valid referrer. Review the [tile policy](https://operations.osmfoundation.org/policies/tiles/) before promotion or high-traffic use. The public service has no availability guarantee. Change the tile source and attribution or disable the layer if traffic requires a separate arrangement.

## Application and third parties

The [license notice](../LICENSE) reserves the source decision for the owner. For an MIT release, verify ownership, add the approved holder and year to the [proposal](MIT-PROPOSAL.txt), remove the draft statement and place the approved license in LICENSE with the data and third-party exclusions preserved. Set package.json license to MIT and update the lockfile metadata. The private npm flag prevents accidental registry publication and can remain true.

The repository and compiled preview include [notices](../public/licenses) for Vazirmatn and Inter under SIL OFL 1.1, Lucide's ISC and inherited icon notices, React, React DOM, Scheduler, Tailwind and Zod. Fontsource supplied the unmodified WOFF2 assets. Toolchain dependencies stay under their own package terms.

The supplied ZIP did not establish rights for the historical dataset. Its raw files and comparison are in the separate reference folder. Keep them out of the public repository unless the owner establishes permission. Its osm subfolder separately contains adapted OSM extracts under ODbL. This document records the release approach and outstanding decisions. It cannot certify third-party ownership or replace legal review.
