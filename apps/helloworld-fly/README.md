# Hello World — Fly.io

Shared SQLite counter on one machine with a persistent volume. Requires Bun and the Fly CLI.

```sh
bun run dev                 # http://localhost:3000
npm test                    # Node.js 22.13+
```

## Deploy

Choose a unique app name and set it in `fly.toml`.

```sh
fly auth login
fly apps create YOUR_APP_NAME
fly volumes create counter_data --region fra --size 1
fly deploy --ha=false
fly open
```

Keep one machine and the volume mounted at `/data` to preserve data.
