# Hello World — Railway

Shared SQLite counter on one replica with a persistent volume. Requires Bun and the Railway CLI.

```sh
npm ci
bun run dev                 # http://localhost:3000
npm test                    # Node.js 22.13+
```

## Deploy

Run from this directory. Infrastructure is defined in `.railway/railway.ts`; see the [configuration guide](.railway/README.md).

```sh
railway login
railway init --name helloworld-railway-test
railway config plan
railway config apply
railway service link helloworld-railway
railway variable set DATABASE_PATH=/data/counter.sqlite PORT=3000
railway up . --path-as-root --ci
railway domain --port 3000
```

Apply infrastructure before deploying. Keep one replica and the volume mounted at `/data` to preserve data.
