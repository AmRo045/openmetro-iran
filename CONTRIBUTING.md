# Contributing to OpenMetro Iran

برای گزارش خطا، روی ایستگاه بزنید و «پیشنهاد اصلاح» را انتخاب کنید. نشان نارنجی مربوط به پیشنهاد شماست. برای ایستگاه جدید از «مشارکت» وارد ویرایشگر شوید. نام فارسی و انگلیسی، موقعیت، وضعیت و نشانی منبع را وارد کنید. پیش‌نمایش JSON را بررسی کنید و در فرم گیت‌هاب قرار دهید. تغییرات پس از بررسی نگه‌دارندگان منتشر می‌شوند.

## Report from the map

1. Open a station or a line. Follow its issue link, or choose **Contribute** for all eight forms. If a browser drops a long URL, paste the proposal JSON into Context.
2. In the editor, choose an existing stop or **New**. Move the orange marker or type decimal degrees. Enter bilingual names, status, a public HTTP(S) source URL and notes describing line, neighbors, date or changed fields. Preview, copy or download the proposal before leaving. Drafts are held in memory.
3. Link a dated operational announcement for openings. Specify whether the point is an entrance, train stopping position or station complex. For wheelchair updates, identify the available entrance and continuous path. Redact personal details. Never submit protected commercial map traces.
4. Submitting through GitHub requires a GitHub account. The application stores no GitHub credentials. A maintainer can also review a downloaded proposal.

## Change data in a fork

Fork the repository. Clone the fork, create a branch, install with `npm ci`, and work under `data/networks/tehran`. Any direct edit link uses GitHub's regular fork and PR process. Keep a single purpose per PR.

1. Add a source key in network.json with title, URL and ISO checked date. The network review date must cover the edit. Retain prior applicable sources. In the PR explain the right to redistribute geographic data and how you checked the claim.
2. Update the station file matching its permanent ID. Keep old spellings as aliases. Correct lat and lon in WGS84 and inspect connecting geometry endpoints. Do not silently substitute an entrance. Preserve real platform offsets. Update checked, verification and sources. Unknown attributes stay null.
3. For a new stop, copy a nearby station file, replace the ID and every inherited value including references, and remove unrelated OSM node IDs. Insert the ID in the correct service order in lines/N.json. For an interchange reuse the same station ID on both lines only when an actual passenger connection exists.
4. When splitting a segment A to B, remove A_B from geometry/N.json and add A_new and new_B if reuse is permitted. Shape points are longitude first. Omit an unavailable shape and document the resulting warning. Never hand-draw fictitious track curves.
5. A new service has its own ID, ordered station IDs and status. A branch references the primary service in branchOf and shares its junction. For example, 4a connects bimeh to mehrabad-12 and mehrabad-46. Do not put an unopened stop on an open service. Keep the operating sequence intact while recording separate prospective connectors. The planner assumes a change between different service IDs.
6. Run `npm run check`, inspect every warning and run `npm run e2e` with Chromium installed. Review both languages at city and station zoom. Update tests and dated coverage notes for intentional topology changes. Only run `npm run schema` after changing the data model. Commit schema snapshots with that change. Generated public/data, dist, cache files and personal coordinates stay out of Git.
7. Open a pull request against main. Include evidence, dates, licenses, status and before/after routing examples. Require independent maintainer review before merge. The main workflow publishes successful builds when Pages is configured.

The adapted dataset uses ODbL 1.0. Contributions must be legally compatible. Check [rights](docs/DATA-SOURCES-AND-LICENSING.md) before contributing code while the source license decision is pending. See [conduct](CODE_OF_CONDUCT.md).
