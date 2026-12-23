# OpenMetro Iran · R01 delivery

**Review date** 23 December 2026. **Status** Local build and verification completed. No live repository, remote workflow run or deployment. The owner has a source licensing decision before public release.

## What changed

| Measure | 16 December 2022 | R01 |
|---|---:|---:|
| Numbered lines | 7 | 7 |
| Distinct complexes | 122 after matching | 145 |
| Memberships across lines | 139 | 162 |
| Modeled service sequences | 7 simple lists | 10 services |
| Mapped rail segments | 0 track shapes | 155 |
| Mapped entrance nodes | 0 | 259 |

All original identities were mapped. Seventeen inter-line transfers use shared IDs. The 23 additions include older omissions as well as subsequent openings.

| Line | Additions |
|---|---|
| 1 | شهر آفتاب، فرودگاه امام خمینی، شهر پرند |
| 4 | علامه جعفری، مهرآباد پایانه‌های ۱ و ۲، مهرآباد پایانه‌های ۴ و ۶ |
| 5 | شهید فخری‌زاده، شهید سپهبد قاسم سلیمانی (هشتگرد) |
| 6 | کوهسار، شهدای کن، شهران، شهر زیبا، آیت‌الله کاشانی، کارگر، بوستان لاله، مریم مقدس، بهار شیراز، سرباز وطن، میدان خراسان |
| 7 | میدان کتاب، شهید دادمان، شهدای هفده شهریور، ورزشگاه تختی |

The [migration report](DATA-MIGRATION-REPORT.md) and companion crosswalk cover all old rows. Nineteen Persian display strings changed, including شهرری, مصلی امام خمینی, میرزای شیرازی and شهید حقانی. Shademan was consolidated. Positions now use mapped stops. The largest changes include Ali Abad at approximately 2,218 m and Garmdarreh at 1,569 m.

## Confidence and remaining work

- The operator portal was inaccessible. Service memberships were compared with route lists. Of 145 complexes, 142 are cross-checked and 3 need additional coordinate or platform review, namely Eram, Garmdarreh and Fakhrizadeh. No anchor is solely legacy. No claim of field verification is made.
- The [research log](DATA-RESEARCH-REPORT.md) documents disputed services. Transfers at 17 Shahrivar to Line 6 and Kashani to Line 4 were excluded. The western commuter extension assumes a train change at Golshahr.
- All 145 complexes have at least one mapped entrance. OSM identifies wheelchair status at 14 complexes and 35 entrance nodes. The remaining 131 station values are unknown. Fifty-two opening dates are present. Ninety-three are outstanding. Passage availability and exact underground alignment remain unverified.

## Delivered application

The project uses React, TypeScript, Vite, Tailwind and native SVG with Web Mercator. Local assets support an independent bilingual light/dark map, two-finger gestures, collision-managed labels, station details, line explorer, contextual links, on-demand geolocation, data downloads, offline caching and a proposal editor. Optional city tiles fail back to the local map. Routing uses station and service states, branch changes, two optimization priorities and terminal directions. No estimated duration is fabricated.

Source JSON, schemas, tests, migration replay, PR and issue templates and the official Pages pipeline are included. [Architecture](ARCHITECTURE.md) and [design](DESIGN-DECISIONS.md) explain the choice of SVG. Review [known limits](KNOWN-LIMITATIONS.md) before release. Browser fixtures checked OSM failure and tile rendering behavior without certifying a live provider. No live GitHub issue or code change was submitted.

## Verification and release

- A clean install from the lockfile succeeded. TypeScript, Biome, data validation, 31 Vitest cases, 13 Playwright cases and production builds passed. All 42,050 ordered pair and objective combinations matched a second implementation. Seven non-blocking geographic warnings were reviewed. See the [test report](TEST-REPORT.md) and [screenshots](screenshots).
- From openmetro-iran run npm ci and npm run dev. Use npm run check and npm run e2e with Chromium installed before pushing. The static preview in the delivery works over localhost without npm.
- Review [licensing](DATA-SOURCES-AND-LICENSING.md). MIT is proposed for original code. The OSM-derived data remain ODbL 1.0. Keep historical material out of Git until permission is established. Use openmetro-iran as the repository root, select GitHub Actions for Pages, then push main. The [deployment guide](DEPLOYMENT-GUIDE.md) covers the exact steps and checks.
