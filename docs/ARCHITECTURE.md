# Architecture and data contract

The static client uses React, strict TypeScript, Vite, Tailwind utilities and local CSS, Lucide, Vazirmatn and Inter. Zod schemas define the editable contract and validate proposals. No server, worker-based routing, backend credential or user database is involved.

## Source and build

The versioned [network](../data/networks/tehran/network.json) supplies identity, review date, west/south/east/north bounds and a keyed source registry. Station and line filenames must match their permanent IDs. Run npm run schema after deliberately changing src/model.ts. JSON Schema snapshots in [data/schemas](../data/schemas) support editors. CI compares them with Zod's generated definitions.

- Stations carry bilingual labels, aliases, WGS84 decimal lat and lon, status, checked date, verification, sources and optional OSM IDs. Use null for unknown opening, wheelchair or entrance fields. Each entrance may have nullable names and its own wheelchair tag.
- Each line holds number, translations, status, web color, reference color and services. A service contains ordered station IDs. First and last stops are the direction terminals. A branch references the primary service. Different platforms are represented by distinct OSM stop IDs and geometry endpoints. A shared station ID allows changing trains. Never merge by distance alone.
- Geometry files map ordered from_to keys to longitude/latitude pairs. Adjacent stop geometry is shared in reverse. Missing shapes produce a warning and a dashed straight connector. Inactive service segments are dashed and excluded from routing. There is no track intersection inference.

The compiler rejects schema mismatches, filename/ID conflicts, duplicate identifiers, missing sources, invalid dates or colors, geographic bounds violations, duplicate sequence entries, unattached branches, inactive stops on open routes, orphaned shapes, endpoint discrepancies over the hard threshold and disconnected active stations. Distances below 300 m or above 6 km between adjacent stops, close station pairs, large entrance offsets, missing shapes and platform offsets over 200 m trigger review. Investigate warnings before merging. Schema rules cannot prove a source is true.

The compiler writes a single runtime JSON containing source records, normalized bilingual search terms, service graph, active line memberships, transfer IDs, terminal IDs, geometry, credits and calculated statistics. It also writes CSV and GeoJSON. These are build outputs in public/data and copied to dist. No second dataset is maintained. For another city, add a sibling network folder and update the Tehran-specific loader, view bounds, UI and tests together.

## Client

The map uses normalized spherical Web Mercator with one scale for both axes. Coordinates are inverted during pan, pinch and marker editing. Straight-line distances use the haversine formula with a 6,371 km sphere. SVG text uses local browser shaping. The label pass measures actual font widths, reserves station and control boxes, and scores candidate positions for track conflicts.

Journey cost is a lexicographic pair of stops and train changes, or the reverse pair. Dijkstra visits a station and incoming service together. Boarding the first service is free of transfer cost. Every edge adds a stop and each service switch adds one change. The app can show a second optimum when the two objectives differ. It groups consecutive edges into legs with the correct terminal. All services are modeled as bidirectional.

Fragment URLs carry station, line, from, to, few and optional map coordinates. They survive refresh without server rewrites. The app stores only theme and language preferences locally. Browser positioning is requested on demand. A shared map view may disclose the vicinity of a location. Review the view before sharing. Optional city tiles disclose the requested viewport to the provider. Proposals are in memory until copied or downloaded.

The service worker installs a content-hashed cache of the local distribution. An incomplete install cannot replace a working cache. Waiting workers take over when old tabs close. A scope-specific prefix protects other sites on the same origin. External tiles are excluded. The build hashes worker changes as well as assets.
