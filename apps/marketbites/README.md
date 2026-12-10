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

Both variants share one package, lockfile and product implementation. Dev and deploy commands explicitly name the target (`applet` or `cloudflare`), each with its own configuration:

| | MarketBites Core (default) | MarketBites with Learning |
| --- | --- | --- |
| Build | `npm run build:core` | `npm run build:learning` |
| Develop (Applet.one) | `npm run dev:applet:core` | `npm run dev:applet:learning` |
| Develop (Cloudflare) | `npm run dev:cloudflare:core` | `npm run dev:cloudflare:learning` |
| Deploy (Applet.one) | `npm run deploy:applet:core` | `npm run deploy:applet:learning` |
| Deploy (Cloudflare) | `npm run deploy:cloudflare:core` | `npm run deploy:cloudflare:learning` |
| API tests | `npm run test:core` | `npm run test:learning` |

**Currently this is foundation wiring only:** the learning variant behaves like core. Feedback and learning modules are not implemented yet. See [the learning spec](../../specs/mvp-learning.md).

`src/app.js` and `client/app.tsx` contain the shared product. `src/core.js`, `src/learning.js`, `client/core.tsx` and `client/learning.tsx` are explicit composition entry points. The build selects a client entry and writes `generated/server.js`; the stable `src/index.js` forwards its exports for both deployment targets. There are no runtime variant flags.

`npm run build` defaults to core. Target shortcuts (`dev:applet`, `deploy:applet`, `dev:cloudflare`, `deploy:cloudflare`) also default to core. There is no implicit dev or deploy target. `npm test` builds and runs the API suite against both variants sequentially. Builds share the ignored `generated/` directory, so run one variant at a time; the last build determines what either deployment target serves. Both variants are typechecked by `npm run typecheck`. Browser tests default to core; run `TEST_VARIANT=learning npm run test:browser` for the learning variant. Stop any dev server on the test port first so the suite can start the requested variant.

To upgrade a core deployment to learning, run `npm run deploy:applet:learning` or `npm run deploy:cloudflare:learning` for its target, with the same deployment identity. Keep the existing binding, class and object name unchanged to preserve ratings. Separate side-by-side deployments are optional.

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
