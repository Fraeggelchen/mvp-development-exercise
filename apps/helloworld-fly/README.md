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

## Learning variant

The same package and product, composed with two modules (see `specs/mvp-learning.md`):

- **Feedback** (`src/modules/feedback*.js`): floating “Feedback” button, “Hilft dir das?” Yes/No plus optional comment (max. 500 characters). Opens automatically once per page load after a rating is saved.
- **Learning** (`src/modules/learning*.js`): `stand_viewed` (a visitor chose a stand) and `rating_created` (written inside the rating transaction) events, and a public dashboard at `/learning`.

| | Core | Learning |
| --- | --- | --- |
| Entry point | `src/server.js` → `src/site.js` | `src/server-learning.js` → `src/learning-site.js` |
| Local | `bun run dev:core` | `bun run dev:learning` |
| Fly app | `fly.toml` | `deployments/learning/fly.toml` |

Core never imports the modules; its integration points (browser events `marketbites:stand-details-shown` / `marketbites:rating-saved`, the `onRatingCreated` callback and the page slot) are no-ops there. No accounts, cookies or personal data: events store only event ID, name, stand ID and server time. Counts are actions, not people.

| Method | Path | Learning only |
| --- | --- | --- |
| POST | `/api/events` | `{ "id": "<uuid>", "name": "stand_viewed", "standId": "…" }` |
| POST | `/api/feedback` | `{ "answer": "yes" \| "no", "text": "…" }` |
| GET | `/api/learning` | Dashboard data |

Deploy the learning app separately, with its own volume and database:

```sh
fly apps create helloworld-counter-sandra-2026-learning
fly volumes create learning_data --app helloworld-counter-sandra-2026-learning --region fra --size 1
fly deploy -c deployments/learning/fly.toml --ha=false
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
