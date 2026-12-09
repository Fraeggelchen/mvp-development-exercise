# MarketBites — MVP workshop reference

A food-and-drink rating app for exploring MVP development. Use it as a working reference, then build the simpler version described in [Exercise 1](../../specs/exercise-1.md).

## Run

Requires Node.js 22.13+.

```sh
npm install -g @applet-one/cli
npm ci
npm run dev                 # http://127.0.0.1:8787
```

Restart `npm run dev` after frontend changes.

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
