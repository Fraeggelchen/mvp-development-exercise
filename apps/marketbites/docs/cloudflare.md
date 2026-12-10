# Deploy MarketBites to Cloudflare

Cloudflare Workers hosts the app, with ratings stored in one SQLite-backed Durable Object. This target uses the locally pinned Wrangler CLI. Applet.one remains available via `dev:applet` / `deploy:applet` and `wrangler.jsonc`; Cloudflare uses the separate `wrangler.cloudflare.jsonc`.

## Setup

Run from `apps/marketbites/` with Node.js 22.13+:

```sh
npm ci
npx wrangler login
```

Choose a Worker name in `wrangler.cloudflare.jsonc` before the first deployment. For multiple Cloudflare accounts, set `CLOUDFLARE_ACCOUNT_ID` to the intended account ID. For CI, supply `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` rather than logging in interactively. Do not commit credentials.

## Develop locally

```sh
npm run dev:cloudflare                  # core, http://127.0.0.1:8787
npm run dev:cloudflare:learning         # learning
```

Restart after frontend changes. Wrangler persists local SQLite state under `.wrangler/`; it does not use or modify production data.

## Validate and deploy

```sh
npm run deploy:cloudflare -- --dry-run  # build and validate without publishing
npm run deploy:cloudflare              # core
# Or:
npm run deploy:cloudflare:learning
```

Both commands build the frontend, optimized images and selected server variant before bundling the Worker. Assets are embedded and served by the same Worker, preserving the app's security and caching headers; no Pages, R2 or separate asset upload is needed. The current bundle is about **6.26 MiB compressed**, so this embedded-assets setup requires **Workers Paid** (10 MiB limit); it exceeds the Free plan's 3 MiB limit. The dry run reports the size so you can recheck after changes.

Wrangler prints the deployed `workers.dev` URL. Check `/health`, the stand list, images, legal pages and voting there. The learning variant also includes feedback, activity tracking and the public `/learning` dashboard. Feedback is publicly visible: use demo data only, never personal or sensitive information.

## Persistence and identity

Submit a rating, refresh, then deploy again. The rating should remain. Keep the Cloudflare account, Worker name, `APPLET_STATE` binding, `AppletState` class, migration history and object name `default` stable. Deploying the learning variant with the same configuration preserves the database.

Cloudflare and Applet.one deployments have **separate databases**. Adding this target does not migrate existing Applet.one ratings or visitor cookies. Local development data is separate as well. Builds share `generated/`, so run one variant/target build at a time.

Before publishing, review image permissions and replace the operator/privacy details as described in the [app README](../README.md).

## Cleanup

```sh
npx wrangler delete --config wrangler.cloudflare.jsonc
```

This deletes the Cloudflare Worker and its Durable Object data, not the Applet.one deployment. Only run it for a deployment you intend to remove.
