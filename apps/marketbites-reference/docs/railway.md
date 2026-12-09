# Deploy MarketBites to Railway

Use Bun, SQLite and a persistent Railway volume. See [Hello World](../../helloworld-railway/) for the server and infrastructure pattern.

## Setup

- Install Bun and the Railway CLI, and create a Railway account.
- Add a Bun HTTP server that listens on `0.0.0.0` and `PORT`; adapt database calls to `bun:sqlite`.
- Replace Durable Object alarms with scheduled cleanup and adapt trusted client-IP handling for rate limits.
- Add a Dockerfile that builds the frontend/media and starts the Bun server.
- Install the `railway` SDK and add `.railway/railway.ts`: Dockerfile builder, one replica, a `/health` check and a volume mounted at `/data`.

Use TypeScript IaC rather than the deprecated `railway.json` format.

## Deploy

Run from `apps/marketbites-reference/`, using the project and service names from your IaC file:

```sh
npm ci
railway login
railway init --name YOUR_PROJECT_NAME
railway config plan
railway config apply
railway service link YOUR_SERVICE_NAME
railway variable set DATABASE_PATH=/data/marketbites.sqlite PORT=3000
railway up . --path-as-root --ci
railway domain --port 3000
```

Apply infrastructure before deploying. Confirm the volume is attached at `/data`; creating a volume alone is not enough.

## Check persistence

Submit a rating, refresh, then upload again with `railway up . --path-as-root --ci`. Once deployment succeeds, the rating should remain. Keep one replica, the same volume and the same database path.

## Cleanup

```sh
railway delete --project YOUR_TEST_PROJECT_ID --yes
railway unlink --yes
```

Railway schedules project deletion. Confirm the test URL is unavailable.
