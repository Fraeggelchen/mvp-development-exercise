# Hello World + MarketBites Basic — Fly.io

One Bun server with one SQLite database on a persistent volume. Requires Bun and the Fly CLI.

- `/` — **MarketBites Basic:** seeded fictional stands; submit a 1–5-star rating and see each stand's average and submission count.
- `/counter` — **Hello World:** the shared `+1` counter from Stage 1.

```sh
bun run dev                 # http://localhost:3000
npm test                    # Node.js 22.13+
```

## API

| Method | Path | |
| --- | --- | --- |
| GET | `/api/stands` | Stands with `ratingCount` and `average` (`null` if unrated) |
| POST | `/api/stands/:id/ratings` | JSON `{ "score": 1–5, "submissionId": "<uuid>" }` |
| GET | `/api/counter` | Counter value (also the Fly health check) |
| POST | `/api/counter/increment` | Atomic `+1` |

A new rating returns `201`. Retrying with the same `submissionId` and payload returns `200` without storing it again; reusing the ID with a different payload returns `409`. Invalid scores return `400`, unknown stands `404`.

Schema creation and seeding are idempotent (`IF NOT EXISTS`, `ON CONFLICT DO NOTHING`), so a database from Stage 1 is extended without losing data.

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
