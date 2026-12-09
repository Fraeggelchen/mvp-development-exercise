# MarketBites reference app

The existing full-featured Bonn market app, rebranded as MarketBites. This is a reference implementation, **not** the simplified exercise app. See the [repository overview](../../README.md) and [exercise specifications](../../specs/exercise-1.md).

**Live:** https://market-bites.applet.works

The app retains the original 17 stands, imported images, taste/atmosphere ratings, price reports, browser voting cookies, maps, favorites and galleries. The legacy `wine` API/database field and `bg_visitor` cookie remain unchanged for compatibility; the UI labels that dimension “Geschmack”.

## Run and test

Run all commands from this directory. Requires Node.js 22.13+ and Applet CLI (validated with 0.4.7).

```sh
npm ci
npm run dev
# http://127.0.0.1:8787
```

```sh
npm run typecheck
npm test
# Install browsers first if needed: npx playwright install chromium webkit
npm run test:browser
applet build --dry-run
```

Re-running `npm run dev` rebuilds frontend changes. Generated output, dependencies, screenshots, test results and local Applet state belong in this directory and are ignored by Git.

## Deploy and preserve state

```sh
npm run deploy
```

Deployment builds before publishing. The npm package is named `marketbites`; the hosting identifier remains `market-reviews-exercise` in `wrangler.jsonc`, in Applet workspace `demo`.

Keep the `APPLET_STATE` binding, `AppletState` class and object name `default` stable across redeployments to preserve data. Do not use `--sync-source`: the embedded media bundle is intentionally larger than the editable-source service supports.

Moving the app into this directory does not require creating a new deployment or changing its database identity. Local `.applet/` state is kept alongside the app.

## Documentation

- Deploy to [Cloudflare](docs/cloudflare.md), [Fly.io](docs/flyio.md) or [Railway](docs/railway.md)
- [Original implementation notes](docs/original-app-readme.md)
- [Booth coordinates](docs/booth-coordinates.md)
- [Privacy launch checklist](docs/privacy-launch-checklist.md)
- [Third-party notices](THIRD_PARTY_NOTICES.txt)

Imported asset permissions and copied operator/legal notices still need review for this deployment. The copy does not imply new permissions or legal review.
