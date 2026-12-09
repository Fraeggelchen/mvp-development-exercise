# Hello World — Fly.io

Shared SQLite counter; Bun 1.3.11. Install Bun and the Fly CLI.

```sh
bun run dev                 # http://localhost:3000
npm test                    # Node.js 22.13+
```

## Deploy

Choose a globally unique name and replace `app` in `fly.toml` with it:

```sh
fly auth login
fly apps create YOUR_APP_NAME
fly volumes create counter_data --region fra --size 1
fly deploy --ha=false
fly scale count 1
fly open
```

Use **one machine and one volume**. SQLite lives at `/data/counter.sqlite`; do not change the mount or delete the volume. Increment, refresh, open another browser, then run `fly deploy --ha=false` again: the value must remain. Local data defaults to `data/counter.sqlite`.
