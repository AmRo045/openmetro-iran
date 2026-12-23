# OpenMetro Iran

نقشهٔ جغرافیایی و مسیریاب متروی تهران و حومه. جست‌وجو، مشاهدهٔ ایستگاه‌ها و انتخاب مسیر پس از اولین بارگیری کامل، بدون اینترنت هم کار می‌کنند. این پروژه مستقل است و وضعیت لحظه‌ای حرکت قطارها را نمایش نمی‌دهد.

A bilingual map and offline journey planner for Tehran, its airports and the western commuter corridor. The project keeps station positions, track shapes and passenger service patterns separate. A crossing on the map only becomes a transfer when services share a station ID.

![Tehran network in Persian](docs/screenshots/1440-fa.png)

**R01 · Data reviewed 23 December 2026.** The current dataset represents 145 station complexes on 7 lines, with 10 modeled services, 17 inter-line transfers and 259 mapped entrance points. Compare [coverage and uncertainties](docs/DATA-RESEARCH-REPORT.md) before using the data for travel decisions. This is an independent community project.

## Run locally

Use Node.js 24.14 or newer in the 24.x line and npm 11. From this directory run

~~~sh
npm ci
npm run dev
~~~

Open the local address printed by Vite. Try **تجریش**, **IKA**, **خط ۴**, **هشتگرد** or **Mehrabad**. Press / to search, use the arrows and Enter to choose, and Escape to dismiss. With the map focused, use arrow keys and + or −. The expand control fits the full regional network. The logo and All lines return to the city area. The city layer is opt-in and needs internet.

## Verify and preview

~~~sh
npm run check
npx playwright install chromium --only-shell
npm run e2e
npm run preview
~~~

The check command validates source files and schema snapshots, checks TypeScript, lints, runs Vitest and creates the static build. Playwright serves that build below /demo/ and writes screenshots into docs/screenshots. Linux CI also installs browser system dependencies. For a compatible pre-installed Chromium, set CHROMIUM_PATH to its executable.

Offline caching runs on the production preview and HTTPS deployments. Wait for the first successful cache install, then reload offline. Serve dist over HTTP. Opening index.html from the filesystem will block fetching data.

## Use and improve the network

- [Browse station files](data/networks/tehran/stations) and [line services](data/networks/tehran/lines). Edit one record and run `npm run validate`. Restart the dev server or run `npm run data` after data edits.
- Open **Open data** in the app to download JSON, UTF-8 CSV and GeoJSON. Published URLs are relative to the deployment root under `data/`.
- [Suggest a change](CONTRIBUTING.md) with the map editor or a GitHub issue. Generated proposals never modify the live dataset. The Pages workflow sets the repository URL automatically.
- [Deploy](docs/DEPLOYMENT-GUIDE.md) from main after reviewing the [license decision](LICENSE). No account, external API key, server process or live timetable is required by the app.

| English dark mode | Journey on mobile |
| --- | --- |
| ![English map](docs/screenshots/1280-en.png) | <img src="docs/screenshots/journey-fa.png" alt="Persian journey planner" width="184"> |

## Project notes

[Original audit](docs/ORIGINAL-PROJECT-AUDIT.md) · [Migration](docs/DATA-MIGRATION-REPORT.md) · [Architecture](docs/ARCHITECTURE.md) · [Design](docs/DESIGN-DECISIONS.md) · [Tests](docs/TEST-REPORT.md) · [Limitations](docs/KNOWN-LIMITATIONS.md) · [Roadmap](docs/ROADMAP.md) · [Delivery](docs/FINAL-DELIVERY-REPORT.md)

**Geographic data** © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), adapted under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). [Source and licensing notes](docs/DATA-SOURCES-AND-LICENSING.md) cover code, fonts, third-party notices and the separate historical archive. MIT for original code awaits the owner's decision.
