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

Both variants share one package, lockfile, product implementation and Applet.one configuration:

| | MarketBites Core (default) | MarketBites with Learning |
| --- | --- | --- |
| Build | `npm run build:core` | `npm run build:learning` |
| Develop | `npm run dev:core` | `npm run dev:learning` |
| Deploy | `npm run deploy:core` | `npm run deploy:learning` |
| API tests | `npm run test:core` | `npm run test:learning` |

**Currently this is foundation wiring only:** the learning variant behaves like core. Feedback and learning modules are not implemented yet. See [the learning spec](../../specs/mvp-learning.md).

`src/app.js` and `client/app.tsx` contain the shared product. `src/core.js`, `src/learning.js`, `client/core.tsx` and `client/learning.tsx` are explicit composition entry points. The build selects a client entry and writes `generated/server.js`; the stable `src/index.js` forwards its exports for Applet.one. There are no runtime variant flags.

`npm run build`, `npm run dev` and `npm run deploy` default to core. `npm test` builds and runs the API suite against both variants sequentially. Builds share the ignored `generated/` directory, so run one variant at a time; the last build determines what Applet.one serves. Both variants are typechecked by `npm run typecheck`. Browser tests default to core; run `TEST_VARIANT=learning npm run test:browser` for the learning variant. Stop any dev server on the test port first so the suite can start the requested variant.

To upgrade a core deployment to learning, run `npm run deploy:learning` with the same deployment identity. Keep the existing binding, class and object name unchanged to preserve ratings. Separate side-by-side deployments are optional.

## Test

```sh
npm run typecheck
npm test
npx playwright install chromium webkit
npm run test:browser
```

## Deploy to Applet.one

Choose your own app name in `wrangler.jsonc` and workspace in `applet.jsonc` before deploying a workshop copy.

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
