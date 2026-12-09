# Hello World — Cloudflare Durable Objects

Shared SQLite counter in one Durable Object. Uses Cloudflare's `cf` CLI.

```sh
npm ci
npm run dev                 # http://127.0.0.1:8787
npm test
npm run build               # validate deployment
```

## Deploy

Choose a unique Worker name in `cloudflare.config.ts`.

```sh
npx cf auth login
npm run deploy
```

Keep the Worker name, `COUNTER` binding and `Counter` export unchanged to preserve data.
