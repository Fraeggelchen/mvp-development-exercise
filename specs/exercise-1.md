# Exercise 1 — Deploy Hello World, then MarketBites Basic

**Baseline:** 30 minutes, hands-on. Use a coding agent to build and deploy a database-backed Hello World, then extend that foundation into a food-and-drink market review app.

See [the application concept and reference](market-reviews.md) for how this generalizes `bonner-gluehwein` beyond Glühwein.

## Learning goal

Understand the smallest useful connection between browser JavaScript, server JavaScript and embedded SQLite, and deploy it before introducing application-specific logic.

This exercise produces a working application, not evidence that a product hypothesis is valid. An MVP is a minimal product used to test a meaningful hypothesis with its intended audience; Exercise 2 connects the application to that learning goal. Minimize unnecessary scope, implementation effort, architectural complexity and operational overhead—not persistence or the safeguards that make the experiment trustworthy.

## Architecture and deployment choice

Use a JavaScript frontend/backend and embedded SQLite, with no separate database service or unnecessary frameworks or services. Participants choose **one of four deployment targets** before the exercise and use that target for both stages and Exercise 2. They do not need to implement or deploy all four.

| Path | Target | Runtime and storage requirements |
| --- | --- | --- |
| Bun + persistent SQLite | Railway | Bun server; SQLite file on a configured persistent volume, not the ephemeral application filesystem |
| Bun + persistent SQLite | Fly.io | Bun server; SQLite file on a configured persistent volume, not the ephemeral application filesystem |
| Platform-managed JavaScript + embedded SQLite | Applet.one | Use the platform-supported JavaScript and embedded SQLite interfaces; verify persistence and deployment behavior in the prepared starter |
| Platform-managed JavaScript + embedded SQLite | Durable Objects | One application Durable Object with embedded SQLite; a thin Worker entry point handles routing |

Application behavior, conceptual data model and acceptance checks are shared. Runtime entry points, HTTP integration, SQL APIs, transaction handling, storage setup and deployment commands are target-specific. Do not assume Bun's SQLite API and Durable Object SQL are interchangeable, or assume Applet.one exposes either API unchanged.

For Bun deployments, use one application instance with one persistent database volume. Do not add replicas that would create independent SQLite databases. For Durable Objects, preserve consistent one-object routing. Verify the equivalent single-database behavior for the Applet.one starter before delivery.

Prepare a starter, deployment configuration, inspection commands and known-good checkpoints for **each of the four targets and both stages**. Exact Applet.one interfaces and all target-specific commands remain to be verified during implementation and rehearsal; this specification does not claim that those instructions already exist.

The teaching material is in `minimal-viable-stack/slides/03-minimal-technology-stack.md` in the separate `tavon-ai/training` repository. Its earlier Cloudflare-only constraint needs reconciliation with this agreed four-target exercise choice.

## Stage 1 — Database-backed Hello World

Build a persistent counter to demonstrate **browser JavaScript → server JavaScript → SQLite → public deployment**.

### Required behavior

- Show a heading, the current counter value and a **+1** button.
- Read the current value from the server when the page loads.
- Clicking **+1** atomically increments the value in SQLite and displays the returned value.
- Initialize the counter to `0` only when it does not already exist. Never reset it on startup.
- Deploy publicly and verify that the value survives refresh and a normal redeployment.

### Minimal interface and data model

- `GET /api/counter`: return the current value.
- `POST /api/counter/increment`: atomically increment and return the new value.
- `counter`: one row containing the shared counter value.

There is **one shared counter per deployment**, not one per visitor. No accounts, cookies, sessions or per-user state. Another browser sees the same stored counter.

## Stage 2 — MarketBites Basic

Extend the deployed JavaScript + SQLite foundation into a review app for food-and-drink stands at one market. It may replace the counter at the same public URL; two separately hosted applications are not required. Keep a source checkpoint and verification record for Stage 1.

### Proposed basic behavior

- Display a small seeded list of fictional stands with name, description, location within the market and category: food, drinks or both.
- Let a visitor select a stand and submit an overall **1–5-star rating** of its food/drink experience.
- Persist ratings in SQLite and display each stand's average rating and submission count.
- Show “No ratings yet” for an unrated stand, not a fabricated score.
- Refreshing or opening another browser shows the same persisted summaries.
- Redeploy and verify that ratings remain stored.

Example fictional stands: a dumpling kitchen, coffee cart, lemonade stand and bakery. Photos are optional, not a prerequisite for the database lesson. Ratings attach to the stand, not individual products. The proposed single-score model keeps the exercise smaller than the reference app's separate taste/atmosphere ratings and price reports.

### Simple shared model

No accounts, anonymous visitor identifiers, cookies or sessions are needed. Each deliberate submission is a new rating; one person may submit more than once. Counts mean submissions, not distinct reviewers. This is a teaching demo, not a reliable public ranking system.

- `stands`: identifier, name, description, market location and category.
- `ratings`: identifier, stand identifier, integer score from 1 to 5 and timestamp.
- Use a unique submission identifier to deduplicate retries. A retry of the same identifier and payload returns the existing result; reuse with a different payload is rejected.
- Compute average and count from stored ratings; do not persist a fabricated initial average.

Disable repeat clicks while a submission is pending. Validate the score and stand identifier on the server and enforce suitable database constraints. Request deduplication does not establish a unique reviewer.

Keep seed initialization idempotent and do not reset user data on startup. A prepared initialization/schema step should extend Stage 1 without destroying its stored counter; the counter UI need not remain visible.

Exercise 2 introduces authenticated ownership separately. These unowned demo ratings must not be silently attached to a signed-in account.

## Participant workflow and timebox

Proposed split: **10 minutes for Hello World, 20 minutes for MarketBites Basic**.

| Minutes | Activity |
| --- | --- |
| 0–3 | Review the selected target's starter; implement the counter UI, endpoints and SQL |
| 3–10 | Test locally, deploy Hello World and verify persistence; save a checkpoint |
| 10–20 | Extend the foundation with seeded stands, rating submission and SQL summaries |
| 20–26 | Test MarketBites locally and deploy to the same target |
| 26–30 | Verify public behavior and persistence; record URL and checks |

Choose a target, install its pinned tooling, complete provider login/account setup, confirm required storage capabilities and costs, and smoke-test its starter deployment before the clock starts. This includes persistent-volume setup for Railway/Fly.io and verification of platform-managed SQLite for Applet.one/Durable Objects.

Rehearse both stages within the timebox. If generation or deployment stalls, use the prepared checkpoint for the selected stage and target rather than sacrificing the whole learning objective. If the sequence does not fit, explicitly revise preparation, scope or duration rather than silently skipping the Hello World deployment.

## Acceptance checks

### Hello World

1. A public URL loads the counter and its current server-stored value.
2. **+1** atomically updates SQLite and displays the new value.
3. Refreshing and opening another browser show the same shared value.
4. A normal redeployment preserves the value.
5. A storage query or prepared inspection command confirms the value exists in SQLite.

### MarketBites Basic

1. A public URL lists seeded food-and-drink stands and allows selecting a stand.
2. A valid 1–5-star rating is persisted; invalid scores and unknown stands are rejected without a write.
3. A stand with no ratings shows “No ratings yet”. Two ratings of 3 and 5 produce a count of 2 and average of 4.
4. Refreshing and opening another browser show the same persisted summaries.
5. Retrying the same submission identifier does not insert a duplicate; conflicting reuse is rejected.
6. A normal redeployment preserves ratings.
7. A storage query or prepared inspection command confirms ratings exist in SQLite, not just memory or browser storage.

For both stages, code review must confirm JavaScript + embedded SQLite and the selected target's single-database routing/storage configuration. Validate input, use parameterized SQL and handle browser/API errors without exposing stack traces or secrets. Use synthetic data only and prepare basic public-demo abuse controls; a shared teaching deployment is not a production service.

A refresh alone does not demonstrate durable storage. For every target, the instructor reference should verify that state survives the relevant process/object lifecycle changes and a normal redeployment using a documented, supported test procedure. For Bun, confirm that the database remains on the mounted persistent volume; for managed runtimes, verify the platform's supported persistence behavior.

## Deliverables

- Source checkpoints for the deployed Hello World and MarketBites Basic stages.
- A public deployment, which may reuse the same URL for both stages.
- A brief verification record covering both stages, including database inspection and redeployment persistence.
- A known-good MarketBites checkpoint for Exercise 2.

Application code will live in this repository; exact layout remains open.

## Non-goals

Accounts, anonymous sessions, per-user state, written reviews, multiple rating dimensions, price reporting, maps, geolocation, galleries, favorites, rankings, multiple markets, live data import and analytics dashboards. Seeded stands and ratings are fictional training data. Do not collect real personal data or copy the reference app's images/business data without reviewing reuse rights.

## Open implementation decisions

Confirmation of the proposed single-score stand-rating model, shared versus target-specific code organization, verified Applet.one interfaces, concrete starter structures, provider storage/deployment settings, sample fixtures, API routes/error shapes, abuse controls and local/deployed inspection commands for all four targets. The two-stage sequence and no-account teaching model remain the baseline; exact commands and the proposed 10/20-minute split require rehearsal.
