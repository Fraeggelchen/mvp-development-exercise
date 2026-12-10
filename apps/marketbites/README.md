# MarketBites — MVP workshop reference

A food-and-drink rating app for exploring MVP development. Use it as a working reference, then build the simpler version described in [Exercise 1](../../specs/exercise-1.md).

## Run

Requires Node.js 22.13+.

```sh
npm install -g @applet-one/cli
npm ci
npm run dev:applet          # http://127.0.0.1:8787
```

Restart the dev command after frontend changes.

## Core and learning variants

Both variants share one package, lockfile and product implementation. Dev and deploy commands explicitly name the target (`applet` or `cloudflare`), each with its own configuration. Applet.one also has separate deployment configurations for core and learning:

| | MarketBites Core (default) | MarketBites with Learning |
| --- | --- | --- |
| Build | `npm run build:core` | `npm run build:learning` |
| Develop (Applet.one) | `npm run dev:applet:core` | `npm run dev:applet:learning` |
| Develop (Cloudflare) | `npm run dev:cloudflare:core` | `npm run dev:cloudflare:learning` |
| Deploy (Applet.one) | `npm run deploy:applet:core` | `npm run deploy:applet:learning` |
| Deploy (Cloudflare) | `npm run deploy:cloudflare:core` | `npm run deploy:cloudflare:learning` |
| API tests | `npm run test:core` | `npm run test:learning` |

Core contains browsing and ratings only. The learning variant adds:

- **Feedback:** a floating lower-right button opens a Yes/No form with optional text (500 characters), persisted in SQLite. The panel also opens after a saved rating or added favorite, at most once per page load (refreshing resets the automatic invitation); close it with × or Escape and reopen manually anytime.
- **Learning:** deduplicated stand-view events, transactional rating-creation events and a public `/learning` dashboard with totals, most-viewed stands and the latest 20 text responses.

The dashboard requires no login. Feedback is publicly visible: use demo data only, never personal or sensitive information. There are no retention/deletion features. See [the learning spec](../../specs/mvp-learning.md).

`src/app.js` and `client/app.tsx` contain the shared product. `src/core.js`, `src/learning.js`, `client/core.tsx` and `client/learning.tsx` are explicit composition entry points. The build selects a client entry and writes `generated/server.js`; the stable `src/index.js` forwards its exports for both deployment targets. There are no runtime variant flags. Local modules live under `src/modules/` and `client/modules/`; core does not import them. The learning build also includes its dashboard route, styles and privacy disclosure.

`npm run build` defaults to core. Target shortcuts (`dev:applet`, `deploy:applet`, `dev:cloudflare`, `deploy:cloudflare`) also default to core. There is no implicit dev or deploy target. `npm test` builds and runs the API suite against both variants sequentially. Builds share the ignored `generated/` directory, so run one variant at a time; the last build determines what either deployment target serves. Both variants are typechecked by `npm run typecheck`. Browser tests default to core; run `TEST_VARIANT=learning npm run test:browser` for the learning variant. Stop any dev server on the test port first so the suite can start the requested variant.

The reference deployments have separate app identities and databases:

- **Core:** https://market-bites.applet.works — configuration in the app root.
- **Learning:** https://market-bites-learning.applet.works — configuration in `deployments/learning/`.
- **Dashboard:** https://market-bites-learning.applet.works/learning

`deploy:applet:learning` builds the learning variant and stages its bundled Worker inside the learning deployment directory before publishing. It explicitly selects that project directory because the CLI otherwise prefers npm's original working directory. It does not update the core deployment or copy its ratings.

To upgrade a core deployment in place instead, build learning and publish it using that deployment's configuration (`npm run build:learning && applet deploy` from the app root). Keep the app identity, binding, class and object name unchanged to preserve ratings.

### Module integration points

- `App` accepts optional `onStandViewed`, `onRatingSaved` and `onStandFavorited` callbacks and a feedback UI slot. The learning composition uses the latter two to invite feedback. Details signal once after rendering; reopening counts again. Tracking retries once with the same event ID and never blocks browsing.
- `AppletState` accepts a `recordRatingCreated` callback, invoked only for new ratings inside `storage.transactionSync`. If recording fails, the rating rolls back too. A per-submission request ID keeps first-vote retries stable even if the cookie response was lost.
- `src/learning.js` mounts `POST /api/feedback`, `POST /api/events` (views only) and `GET /api/learning`, reusing the product's origin, payload-size and network-rate protections.
- Feedback exposes `submit` and `report`; learning exposes activity recording and `report`. Dashboard composition receives feedback's reporting interface explicitly. Neither module queries the other's tables.

Tests cover both builds, core-to-learning upgrades, module independence, event deduplication, transaction rollback, first-vote retries, persistence across state restarts and browser integration. Persistence across an actual redeployment still needs a deployment check.
On Cloudflare, `deploy:cloudflare:core` and `deploy:cloudflare:learning` use the same Worker configuration. Deploying learning upgrades that Worker in place; keep the account, Worker name, binding, class and object name unchanged to preserve ratings. Use distinct Worker names if you want separate side-by-side Cloudflare deployments.

## Test

```sh
npm run typecheck
npm test
npx playwright install chromium webkit
npm run test:browser
```

## Deploy to Applet.one

Choose your own app name in `wrangler.jsonc` and workspace in `applet.jsonc` before deploying a workshop copy. For a separate learning copy, also update the configuration files under `deployments/learning/`.

```sh
applet login
npm run deploy:applet
```

Deployment builds the frontend and images before publishing. Do not use `--sync-source`.

Keep the app identity, `APPLET_STATE` binding, `AppletState` class and object name `default` unchanged to preserve ratings across deployments.

## Deploy to Cloudflare

Cloudflare Workers and SQLite-backed Durable Objects are also supported, without changing the Applet.one deployment. Choose a Worker name in `wrangler.cloudflare.jsonc`, then run:

```sh
npx wrangler login
npm run dev:cloudflare                   # local development
npm run deploy:cloudflare -- --dry-run   # validate without publishing
npm run deploy:cloudflare                # deploy core
# npm run deploy:cloudflare:learning     # deploy learning instead
```

The embedded-assets bundle currently requires **Workers Paid** (~6.26 MiB compressed, above the Free plan's 3 MiB limit). Cloudflare and Applet.one have separate databases; existing ratings are not automatically transferred. See the [Cloudflare guide](docs/cloudflare.md) for setup, persistence, limits and cleanup.

## Other deployment options

- [Fly.io](docs/flyio.md)
- [Railway](docs/railway.md)

## Workshop notes

This reference includes maps, galleries, favorites and cookie-based voting. The workshop's simpler app does not need all of these features.

Source images and seed data are included. Before publishing your own copy, review image permissions and replace the operator/privacy details. See [third-party notices](THIRD_PARTY_NOTICES.txt).
