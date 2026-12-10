# Exercise 1 — Build and deploy

**Time:** 30 minutes. Use a coding agent to deploy a persistent Hello World counter, then build a small MarketBites app.

## Goal

Understand the connection between browser JavaScript, server JavaScript and embedded SQLite. Verify that data survives refresh and redeployment.

## Architecture and deployment choice

Choose one target before starting:

| Target | Runtime and storage |
| --- | --- |
| Railway or Fly.io | Bun + SQLite on a persistent volume; one application instance |
| Applet.one or Cloudflare Durable Objects | Platform-managed JavaScript + embedded SQLite; consistent routing to one application database |

Use the same target for both stages. No separate database service. The [Hello World examples](../README.md#hello-world-examples) include target-specific setup and commands.

Complete installation, provider login and storage setup before the exercise. Have working checkpoints available if implementation or deployment stalls.

## Stage 1 — Hello World counter

- Show the server-stored counter and a **+1** button.
- `GET /api/counter` returns the value.
- `POST /api/counter/increment` atomically increments and returns it.
- Initialize one shared SQLite counter to `0` only if it does not exist.
- Deploy, verify persistence and save a source checkpoint.

The counter is shared across browsers, not personal to each visitor.

## Stage 2 — MarketBites

Extend the foundation into a small [market review app](marketbites.md). Reusing the same deployment URL is fine.

- Seed a few fictional stands with name, description, market location and category: food, drinks or both.
- Let visitors select a stand and submit an overall integer **1–5-star rating**.
- Store ratings in SQLite and calculate each stand's average and submission count.
- Show “No ratings yet” for an unrated stand.

No accounts, cookies or ownership: each deliberate submission is a new rating. Counts mean submissions, not distinct reviewers. Use a submission ID to deduplicate retries; reject reuse with a different payload. Disable Submit while sending.

Validate input on the server, use parameterized SQL and database constraints, and show retryable errors. Keep seed initialization idempotent and preserve existing data when extending the schema. Photos, maps, favorites and multiple rating dimensions are not required.

## Steps and timebox

| Minutes | Activity |
| --- | --- |
| 0–10 | Build, deploy and verify the counter; save a checkpoint |
| 10–25 | Build and deploy MarketBites |
| 25–30 | Verify stored ratings and persistence |

## Done when

- Both stages have source checkpoints and a public deployment.
- Refreshing and another browser show the same stored counter and rating summaries.
- Ratings of 3 and 5 produce a count of 2 and average of 4.
- Invalid scores and unknown stands are rejected; retries do not duplicate ratings.
- A database inspection confirms the stored values.
- Restarting the runtime and a normal redeployment preserve data. A refresh alone is not sufficient.

## Next

[Exercise 2](exercise-2.md) focuses on integrating feedback and learning modules. Its prepared implementation currently targets Applet.one; participants using another target need a compatible checkpoint or adapter prepared beforehand, not a runtime migration during the exercise.
