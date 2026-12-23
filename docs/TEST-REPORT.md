# Verification report · R01

Local runs on 23 December 2026 used Node 24.24.0, npm 11.21.3, Python 3, Playwright 1.66.1 and headless Chromium 158.0.8127.0 on Linux. npm ci was run against the populated local npm cache. The environment's Chromium launcher pointed at a missing executable and the Playwright CDN was unavailable. A separate Chromium executable from @sparticuz/chromium was used via CHROMIUM_PATH. It is not a runtime dependency. CI is configured to fetch Playwright's own browser.

| Gate | Result |
|---|---|
| Original archive and replay | Original JSON retained byte for byte. Python replay reproduced all normalized files and the 139-row crosswalk. |
| Source validation | Passed with seven review messages and no blocking errors. Schema snapshots matched the model. |
| TypeScript and Biome | Strict check and lint passed. |
| Vitest | 31 passed. |
| Playwright | 13 passed against production under /demo/. |
| Development mode | Vite startup and an English airport query returned three matches. |
| Production | Two successful builds, with repository URL set for link checks and unset for the packaged preview. |
| Preview | Opened Tajrish by fragment and reloaded offline with no remote repository specified. |

## Test coverage

The [core suite](../tests/core.test.ts) checks inverse projection, north and local scale, normalization, aliases and line search, schema rejection, orphaned and inactive nodes, connected service states, branch changes, line exchanges, route priorities, proposals, exports and URL round trips. It checks every operational stop for reachability from the airport and every edge for its return counterpart. In this model Aftab to Tajrish has a 25-stop option with four transfers and a 27-stop option with one.

The [browser suite](../tests/app.spec.ts) exercises drag, zoom, touch pinch using the Chromium DevTools protocol, click selection, keyboard and mouse search, Persian and English, theme and reload, a line and airport branch, origin/destination reversal, preferences, offline reload, location granted and denied, proposal marker drag, evidence and download, access links, and repository URL construction. The city success path uses a small synthetic image fixture. A separate test aborts tile requests to verify fallback. Nothing was posted to GitHub. The workflow and eight issue forms were parsed as YAML locally.

## Exhaustive routing check

The optional command `node scripts/check-pairs.mjs` rebuilt a separate service-state graph from the ordered lists and used scalar costs with queue relaxation. All 42,050 comparisons matched the application optimum, including 145 × 145 ordered station pairs for each of the two objectives and the zero-distance cases. This checks the algorithm against the modeled topology. It cannot certify trains or transfers in the field.

## Screenshots and corrections

| CSS viewport | Persian light | English dark |
|---|---|---|
| 1440 × 900 | [Desktop](screenshots/1440-fa.png) | [Desktop](screenshots/1440-en.png) |
| 1280 × 800 | [Laptop](screenshots/1280-fa.png) | [Laptop](screenshots/1280-en.png) |
| 768 × 1024 | [Tablet](screenshots/768-fa.png) | [Tablet](screenshots/768-en.png) |
| 390 × 844 | [Mobile](screenshots/390-fa.png) | [Mobile](screenshots/390-en.png) |
| 360 × 800 | [Mobile](screenshots/360-fa.png) | [Mobile](screenshots/360-en.png) |

[Mobile journey](screenshots/journey-fa.png) · [Mobile station](screenshots/station-390.png) · [Laptop station](screenshots/station-1280.png)

Inspection led to suppressing the installation notice on first load, reserving space around controls, separating platform markers and delaying entrance arrows until there is room. Screenshot tests check page width, panel bounds and label intersections. They allow small text bounding-box overlaps and do not guarantee perfect placement on every pan. An entrance test originally matched both an SVG title and a link. It now targets the link by its role and checks the map marker after zoom.

## Warnings and outstanding checks

Five long distances are Aftab–IKA, IKA–Parand, Garmdarreh–Vardavard, Hashtgerd–Fakhrizadeh and Fakhrizadeh–Golshahr. Two warnings come from the same 354 m offset between the Line 5 platform and the primary Eram anchor. Both segments stay in the graph. Vite reports two Lucide module-level use-client directives. These are client-only bundles. No failed import or missing font was observed.

No physical-device testing, formal accessibility certification, live provider availability test, third-party account interaction or actual GitHub deployment was performed. The browser test is local emulation of a static project subpath. See [limitations](KNOWN-LIMITATIONS.md).
