# MarketBites — MVP workshop reference

A food-and-drink rating app for exploring MVP development. Use it as a working reference, then build the simpler version described in [Exercise 1](../../specs/exercise-1.md).

## Run

Requires Node.js 22.13+.

```sh
npm install -g @applet-one/cli
npm ci
npm run dev                 # http://127.0.0.1:8787
```

Restart the dev command after frontend changes.

## Core and learning variants

Both variants share one package, lockfile and product implementation, with separate Applet.one deployment configurations:

| | MarketBites Core (default) | MarketBites with Learning |
| --- | --- | --- |
| Build | `npm run build:core` | `npm run build:learning` |
| Develop | `npm run dev:core` | `npm run dev:learning` |
| Deploy | `npm run deploy:core` | `npm run deploy:learning` |
| API tests | `npm run test:core` | `npm run test:learning` |

Core contains browsing and ratings only. The learning variant adds:

- **Feedback:** a floating lower-right button opens a Yes/No form with optional text (500 characters), persisted in SQLite. The panel also opens after a saved rating or added favorite, at most once per page load (refreshing resets the automatic invitation); close it with × or Escape and reopen manually anytime.
- **Learning:** deduplicated stand-view events, transactional rating-creation events and a public `/learning` dashboard with totals, most-viewed stands and the latest 20 text responses.

The dashboard requires no login. Feedback is publicly visible: use demo data only, never personal or sensitive information. There are no retention/deletion features. See [the learning spec](../../specs/mvp-learning.md).

`src/app.js` and `client/app.tsx` contain the shared product. `src/core.js`, `src/learning.js`, `client/core.tsx` and `client/learning.tsx` are explicit composition entry points. The build selects a client entry and writes `generated/server.js`; the stable `src/index.js` forwards its exports for Applet.one. There are no runtime variant flags. Local modules live under `src/modules/` and `client/modules/`; core does not import them. The learning build also includes its dashboard route, styles and privacy disclosure.

`npm run build`, `npm run dev` and `npm run deploy` default to core. `npm test` builds and runs the API suite against both variants sequentially. Builds share the ignored `generated/` directory, so run one variant at a time; the last build determines what Applet.one serves. Both variants are typechecked by `npm run typecheck`. Browser tests default to core; run `TEST_VARIANT=learning npm run test:browser` for the learning variant. Stop any dev server on the test port first so the suite can start the requested variant.

The reference deployments have separate app identities and databases:

- **Core:** https://market-bites.applet.works — configuration in the app root.
- **Learning:** https://market-bites-learning.applet.works — configuration in `deployments/learning/`.
- **Dashboard:** https://market-bites-learning.applet.works/learning

`deploy:learning` builds the learning variant and stages its bundled Worker inside the learning deployment directory before publishing. It explicitly selects that project directory because the CLI otherwise prefers npm's original working directory. It does not update the core deployment or copy its ratings.

To upgrade a core deployment in place instead, build learning and publish it using that deployment's configuration (`npm run build:learning && applet deploy` from the app root). Keep the app identity, binding, class and object name unchanged to preserve ratings.

### Module integration points

- `App` accepts optional `onStandViewed`, `onRatingSaved` and `onStandFavorited` callbacks and a feedback UI slot. The learning composition uses the latter two to invite feedback. Details signal once after rendering; reopening counts again. Tracking retries once with the same event ID and never blocks browsing.
- `AppletState` accepts a `recordRatingCreated` callback, invoked only for new ratings inside `storage.transactionSync`. If recording fails, the rating rolls back too. A per-submission request ID keeps first-vote retries stable even if the cookie response was lost.
- `src/learning.js` mounts `POST /api/feedback`, `POST /api/events` (views only) and `GET /api/learning`, reusing the product's origin, payload-size and network-rate protections.
- Feedback exposes `submit` and `report`; learning exposes activity recording and `report`. Dashboard composition receives feedback's reporting interface explicitly. Neither module queries the other's tables.

Tests cover both builds, core-to-learning upgrades, module independence, event deduplication, transaction rollback, first-vote retries, persistence across state restarts and browser integration. Persistence across an actual redeployment still needs a deployment check.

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
npm run deploy
```

Deployment builds the frontend and images before publishing. Do not use `--sync-source`.

Keep the app identity, `APPLET_STATE` binding, `AppletState` class and object name `default` unchanged to preserve ratings across deployments.

## Other deployment options

- [Cloudflare Durable Objects](docs/cloudflare.md)
- [Fly.io](docs/flyio.md)
- [Railway](docs/railway.md)

## Workshop notes

This reference includes maps, galleries, favorites and cookie-based voting. The workshop's simpler app does not need all of these features.

Source images and seed data are included. Before publishing your own copy, review image permissions and replace the operator/privacy details. See [third-party notices](THIRD_PARTY_NOTICES.txt).
