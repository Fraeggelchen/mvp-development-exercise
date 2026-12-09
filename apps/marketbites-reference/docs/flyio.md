# Deploy MarketBites to Fly.io

Use Bun, SQLite and a persistent Fly volume. See [Hello World](../../helloworld-fly/) for the server and deployment pattern.

## Setup

- Install Bun and the Fly CLI, and create a Fly.io account.
- Add a Bun HTTP server and adapt the database calls to `bun:sqlite`.
- Replace Durable Object alarms with scheduled cleanup and adapt trusted client-IP handling for rate limits.
- Add a Dockerfile that builds the frontend/media and starts the Bun server.
- Add `fly.toml` with a unique app name, one machine, a `/health` check and a `counter_data` volume mounted at `/data`.
- Set `DATABASE_PATH=/data/marketbites.sqlite`.

## Deploy

Run from `apps/marketbites-reference/`:

```sh
fly auth login
fly apps create YOUR_APP_NAME
fly volumes create counter_data --region fra --size 1
fly deploy --ha=false
fly open
```

Set `primary_region` to `fra` in `fly.toml` to match the volume.

## Check persistence

Submit a rating, refresh, then run `fly deploy --ha=false` again. The rating should remain. Keep one machine, the same volume and the same database path.

## Cleanup

```sh
fly apps destroy YOUR_TEST_APP --yes
```

This deletes the test app, machine, volume and data.
