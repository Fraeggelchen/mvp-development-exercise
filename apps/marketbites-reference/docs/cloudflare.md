# Deploy MarketBites to Cloudflare

Use Cloudflare's `cf` CLI and SQLite-backed Durable Objects. See [Hello World](../../helloworld-durable-objects/) for the configuration pattern.

## Setup

- Install `cf` as a dev dependency.
- Add `cloudflare.config.ts` with a unique Worker name and `src/index.js` as the entry point.
- Configure the SQLite-backed `AppletState` export and `APPLET_STATE` binding, keeping the object name `default`.
- Connect the frontend/media build to the Cloudflare bundler.

## Deploy

Run from `apps/marketbites-reference/`:

```sh
npm ci
npx cf auth login
npm run build
npx cf deploy --dry-run
npx cf deploy
```

`cf` needs its own login, separate from Wrangler. Check the build against your account's Worker size limit, including embedded images.

## Check persistence

Submit a rating, refresh, then deploy again. The rating should remain. Keep the Worker name, binding and Durable Object identity stable.

## Cleanup

```sh
npx cf workers delete YOUR_TEST_WORKER --force
```

This deletes the test Worker and its data.
