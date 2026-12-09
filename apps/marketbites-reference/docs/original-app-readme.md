# bonner-gluehwein

A mobile-first Bonn Glühwein voting app, built with **Preact + TypeScript** and an **Applet Worker + Durable Object SQLite** backend.

**Live:** https://bonner-gluehwein.applet.works

## Run locally

Requires Node.js 22.13+ and Applet CLI 0.4.6+ (`npm install -g @applet-one/cli`).

```sh
npm ci
npm run dev
# http://127.0.0.1:8787
```

The build generates optimized media and the frontend before starting Applet's local runtime. After editing source, stop and rerun `npm run dev` (the CLI does not hot-rebuild this frontend).

## Deploy with Applet

```sh
npm run deploy
```

This builds locally and publishes the Worker artifact; do not add `--sync-source` (the media bundle is intentionally larger than the editable-source service supports). Hosting is configured as public in `applet.jsonc`; confirm the target workspace/access in your installed CLI before publishing. `APPLET_STATE` / `AppletState` and object name `default` must stay unchanged on redeploy to retain votes and backups. No external database, CDN, image service, or runtime npm server is needed.

Deployed publicly through Applet in workspace `demo`. The live HTML, health/API endpoints, 17-stand list, image delivery, legal pages, cookie-free browsing, and progressive gallery were smoke-tested with HTTP requests plus desktop Chromium and mobile WebKit. No production test votes were submitted. Confirm photograph/description reuse rights and source date references before promoting the app publicly.

`/impressum` is a standalone, JavaScript-free legal-notice page linked from the footer. It uses the operator details supplied by the project owner: Tavon GmbH, Geschäftsführer Matthias Lübken, Weberstraße 89, 53113 Bonn, Deutschland; info@tavon.ai; Amtsgericht Bonn, HRB 31034. No unprovided VAT ID or telephone number has been invented. Confirm any additionally applicable disclosures before publication. `/datenschutz` is a standalone German privacy-notice draft identifying Tavon as controller and Cloudflare as the infrastructure provider under Tavon's own account. Both legal pages work without JavaScript. The header/footer info popup links to the full notice, and the footer provides a direct Datenschutz link. The hosting entity address and transfer descriptions were cross-checked against Cloudflare's published privacy policy and customer DPA; account-specific terms, log/backup settings, and legal bases still require operator review before publication (see `docs/privacy-launch-checklist.md`).

## Verify

```sh
npm run typecheck
npm test
npx playwright install chromium webkit
npm run test:browser
applet build --dry-run
```

API tests use isolated in-memory SQLite databases, including persistence across object recreation, input validation, edit semantics, cookies, cross-origin protection, browser/network rate limits, and immutable image caching. Browser tests run against the actual local Applet runtime on desktop Chromium, mobile Chromium, and mobile WebKit; they cover 320px layout, search, filters, local favorites, progressive galleries, real voting, edits, modal keyboard handling, and error recovery. Browser tests create votes in **local development state**, never in production. Visual references are saved under `screenshots/`.

## Features

- German-language stand list and Leaflet/OpenStreetMap map with heart markers for favorites, live browser geolocation, and external Google Maps walking navigation.
- Location is requested only on the map, never stored or sent to our API; denied/unavailable location falls back to the mean stand coordinates.
- Two independent ratings: Glühwein and Atmosphäre, each 1–5 stars.
- Optional Glühwein price (1–15 €, without deposit) saved with each rating; cards and details show the median reported price and the number of reports.
- No accounts or names; one editable rating per stand per browser. Technically pseudonymous, not guaranteed fully anonymous.
- Separate rankings for taste and atmosphere, with a minimum of 3 votes to qualify. No invented scores.
- Search, place filters, stand details, swipeable galleries and “Überrasch mich”.
- Mobile bottom navigation, 44px+ primary touch targets, 16px search/select controls to avoid iOS auto-zoom, safe-area padding, native accessible dialogs, keyboard-operable rating radios, and reduced-motion support.
- Personal favorites in local storage.
- Bold, illustrated, neon Christmas aesthetic inspired by GTA VI poster energy, without copying branding or artwork.

## Implementation stack

Follow the neighboring Applet examples (`multiplayer-todo`, `unusual-places`, and `daybreak`), rather than Next.js:

- Worker ES modules with an exported `AppletState` Durable Object.
- Durable Object SQLite (`ctx.storage.sql`) for ratings and server-side rate limits, using the `APPLET_STATE` binding and the named object `default`.
- Preact + TypeScript frontend, bundled by esbuild into generated modules and served by the Worker. No Next.js or SSR server.
- `wrangler.jsonc` for Worker entry point, binding and migrations; `applet.jsonc` for public access and backup configuration.
- Build before `applet dev` / `applet deploy`; Node unit tests plus Playwright browser tests.
- Favorites stay in browser local storage. No accounts. Map location uses the browser Geolocation API and stops when leaving the map.

### Progressive images & bundle size

Applet's artifact subset does not support a Wrangler static-assets directory, R2, D1, or KV. `public/` is an original-source archive, not an automatically deployed directory. `scripts/build.mjs` converts every listing/gallery photo to optimized WebP and embeds the bytes in the **server-side Worker**, not in the browser JS or HTML. The current artifact is ~6.2 MiB, validated by `applet build --dry-run` against the platform's 10 MiB artifact limit. All original files remain intact locally.

- List cards request 480px covers only within 160px of the viewport, using IntersectionObserver plus native lazy loading.
- The initial API response contains summaries, not all descriptions/gallery data.
- Opening a stand fetches its detail metadata, then its first 800px photo; the gallery mounts only the current and adjacent photos as users progress.
- Media and frontend assets use content-versioned URLs, immutable caching and ETags. HTML and votes are not cached.
- One locally hosted Barlow Condensed font; no tracking or photo hotlinking. Only the map requests external OpenStreetMap tiles; the rest of browsing makes no third-party requests.

`generated/` is reproducible and git-ignored. The size budget is enforced during build; future data additions may require retuning compression or a different supported media strategy.

### Voting, privacy & abuse limits

Browsing is cookie-free. Only after a successful first vote does the server set a random HttpOnly, SameSite=Lax browser cookie (Secure on HTTPS, valid for one year from issuance). Only a SHA-256-derived browser identifier is stored with votes; no names or accounts are collected. Votes expire from the active database 365 days after their latest edit; reads/writes prune expired votes and Durable Object alarms clean them when idle. Clearing browser data loses access to previous votes but does not itself delete server records; privacy requests go to info@tavon.ai. Favorites exist only on that device.

Valid submissions are limited to 8 per browser per minute and 30 per network per 10 minutes, including edits. The server uses the platform's `CF-Connecting-IP` header, never user-supplied forwarded-for headers. Application code does not store or log raw IPs; Cloudflare's infrastructure processing and any provider logs are separate. Network counter keys use a secret HMAC and rotate daily; expired counters are cleaned on writes and by a Durable Object alarm. Networks without that header share one fallback bucket (including local development). Shared networks may reach a limit together; clearing cookies, proxies or distributed abuse cannot be completely prevented without stronger identity checks. Any infrastructure backups can retain historic state according to the actual account/service retention policy; do not assume that active-database deletion also erases all provider recovery copies immediately.

Favorites are untrusted local data and ratings are validated server-side. JSON body size is bounded, cross-origin writes are rejected, and only selected public stand fields are served; raw imported HTML/contact metadata are never rendered or exposed by the app API.

## Imported official data

Source: https://bonnerweihnachtsmarkt.de/haendlersuche/?cn-s=&cn-cat=6 (Ausschank).
The source is a live page, not a guaranteed year-specific dataset. Date claims and descriptions are retained verbatim, including inconsistent years; verify before publishing.

- **17 stands**, including all entries in the supplied category, not just those explicitly advertising Glühwein.
- **11 linked galleries** followed, including both “weitere Bilder anschauen” and “mehr Bilder anschauen”.
- **117 images**: 16 listing photos and 101 gallery photos.
- **218 downloaded image files** (~46 MB), including full-size gallery images and the supplied responsive/thumbnail variants.
- Verpoorten Eierpunsch has no listing image or gallery link on the source; no image has been invented.

### Map coordinates

`data/booth-coordinates.csv` supplies 17 map positions, including four marked `best_guess` (shown as approximate in the UI). Build-time joins normalize leading zeroes. Three explicit ID mappings in `scripts/build.mjs` resolve differences between the directory snapshot and CSV: Kaminstube Feuerzangenbowle 143 → 152, Kaminstube Waldhütte 155 → 156, and Weihnachtspyramide Markmann 126 → 128. Verify these against the current market plan before publication. Schwarzwaldgrill (117) and Verpoorten Eierpunsch (029 → 29) have PDF-derived estimates marked `best_guess`; all 17 stands now have map positions. These two additions have not yet been visually verified.

Leaflet JS/CSS are bundled locally. Only opening the map loads `https://tile.openstreetmap.org` tiles, with visible OpenStreetMap attribution. Geolocation is allowed for this origin only. The external tile host is narrowly allowed in CSP; no third-party scripts are loaded. Review the privacy notice and the public OSM tile usage policy before high-traffic deployment; switch to a suitable tile provider if necessary.

Browser tests stub tiles rather than contacting the public tile service. If an older local dev server is running, use `TEST_PORT=8793 npm run test:browser` to test a fresh build on another port.

### Files

- `data/stands.json`: structured metadata, image references and preserved raw entry HTML.
- `public/images/stands/`: downloaded images. JSON `localPath` values are web-root-relative paths under `/images/stands/`.
- `data/source/listings.html`: original listing page snapshot.
- `data/source/gallery-*.html`: original gallery page snapshots.
- `data/source/galleries.json`: gallery page titles, text, image metadata, and archive references.
- `data/source/assets.json`: source URL → local path, byte length and SHA-256 manifest.
- `scripts/import_stands.py`: repeatable importer; requires Python 3, Beautiful Soup and curl.

Metadata includes source IDs/slugs, organization units, contact names, stand locations and numbers (strings, retaining leading zeroes), all listed addresses, telephone numbers, email addresses, website/social/gallery links, complete offer text and HTML, image alt text/titles/captions, original image attributes, and source URLs. Raw HTML retains fields not normalized into the schema. Treat imported HTML as untrusted: sanitize before rendering.

### Refresh

```sh
python3 -m venv .venv
.venv/bin/pip install -r scripts/requirements.txt
.venv/bin/python scripts/import_stands.py
```

The importer refreshes source snapshots and downloads every referenced image variant. It fails on HTTP errors, missing expected content, or unexpected listing pagination instead of silently reporting a complete import. Old files are not automatically deleted.

### Publication note

Public availability is not a license to republish photographs or descriptions. Source URLs are retained for attribution and auditing; confirm permission/usage rights before deploying these assets publicly. Contact information is imported from the public business directory; only expose fields relevant to the app.
