# Hello World — Cloudflare Durable Objects

Shared SQLite counter in one Durable Object, with a thin Worker entry point.

```sh
npm ci
npm run dev                 # http://127.0.0.1:8787
npm test
npm run build               # dry-run deployment
```

## Deploy

```sh
npx wrangler login
npm run deploy
```

Choose a unique Worker `name` in `wrangler.jsonc` before the first deployment. Keep the Worker name, `COUNTER` binding, `Counter` class, migrations and object name `default` stable across redeployments. Every request routes to that one object; no D1 database is needed.

Increment, refresh, open another browser, then deploy again: the value must remain. Local SQLite lives under `.wrangler/state/`; it is separate from deployed storage.
