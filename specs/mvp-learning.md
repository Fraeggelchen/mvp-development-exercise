# MarketBites — Feedback and learning modules

Extend `apps/marketbites/` with two local modules using the existing JavaScript + SQLite stack. The prepared implementation targets **Applet.one**.

**Learning question:** do visitors find MarketBites useful when choosing a food or drink stand? Activity shows actions, not unique visitors or proof of usefulness. Workshop activity is demo data.

## Core and learning variants

- **Core:** the existing browsing-and-rating product, without module UI, routes, tables or events.
- **Learning:** the same product plus feedback, activity tracking and the dashboard.

Use explicit server/client entry points selected at build time: `dev:core`, `dev:learning`, `build:core` and `build:learning`. Keep one package, lockfile, database per deployment and shared product implementation. Upgrading core to learning must preserve ratings.

Prefer readable composition and a little repetition over a generic framework. No new runtime dependencies are expected. Core does not import the modules; its integration callbacks default to no-ops.

## Feedback module

Owns the prompt, validation, SQLite schema, submission behavior and reporting interface. It has no dependency on stands, ratings or learning.

- A floating lower-right Feedback button opens a panel with Yes/No, optional text up to 500 characters, then Submit.
- Automatically open the panel after a successful rating save or adding a favorite, at most once per page load. Reloading resets the invitation for demos and testing. Removing a favorite does not trigger it. Allow closing with a button or Escape, and manual reopening without losing the draft.
- Keep the widget above mobile navigation and usable on small screens.
- `POST /api/feedback` stores answer, text and server timestamp.
- Disable Submit while sending; show thanks on success. On failure, retain input and allow manual retry. No automatic retries or feedback deduplication.
- State that responses are publicly visible in the demo dashboard and must not contain personal or sensitive information.
- Expose reporting functions for Yes/No totals and the latest 20 non-empty comments, including answer and timestamp.

## Learning module

Owns event storage, validation, deduplication, activity queries and the dashboard.

| Event | Trigger | Properties |
| --- | --- | --- |
| `stand_viewed` | Stand details actually shown | Stand ID |
| `rating_created` | New rating persisted | Stand ID |

- Store event ID, name, stand ID and server timestamp. Validate names and stand IDs; enforce event-ID uniqueness in SQLite.
- Accept only `stand_viewed` through public `POST /api/events`. Reopening details is a new view; rerenders are not. Retries reuse the same event ID and must not block browsing.
- Record `rating_created` on the server inside the rating transaction. Both writes commit or roll back together. Edits, failed submissions and retries of a committed rating do not create another event.
- Do not backfill existing ratings or store IP addresses, cookies, account identifiers or feedback text in events.

## Integration points

The host supplies storage, mounts routes and UI, and reuses existing origin, request-size and rate-limit protections. Each module owns its schema setup and accepts dependencies explicitly.

The shared product exposes only:

1. A callback after stand details render.
2. A synchronous callback for a new rating inside its database transaction.
3. A UI slot for the feedback widget, plus callbacks after a rating is saved or a favorite is added to invite feedback. These UI signals are separate from transactional activity recording.

The learning composition wires these points. Dashboard composition receives feedback's reporting interface rather than querying its tables. Feedback works without learning; activity reporting works when feedback is omitted.

## Demo dashboard

Public `/learning` page and data endpoint, with no login:

- Total stand views and new ratings since tracking began.
- Most-viewed stands.
- Yes/No feedback totals and the latest 20 text responses.
- Reminder: “Counts are actions, not unique visitors. Workshop activity is demo data.”

Use totals and tables, not charts or pagination. Render comments as plain text, never HTML.

## Verification

- Both variants build from the same package and pass shared product checks.
- Core mounts no module UI or routes and initializes no module tables on a fresh database.
- Views, rating creation, retries and edits follow the counting rules above; dashboard totals match stored events.
- A recording failure rolls back the rating; tracking failure does not break browsing.
- Feedback works independently, and removing its UI does not break ratings or activity recording.
- The dashboard works without login and handles an omitted feedback section.
- Invalid input is rejected and existing request protections apply to module writes.
- Schema upgrades preserve ratings; feedback and events survive state restarts and normal redeployment.

## Out of scope

Authentication, retention/deletion features, unique-user tracking, funnels, A/B tests, external analytics, additional deployment targets, plugin systems and separate module deployments.

This is a principles-focused demo using workshop data, not a production-ready public feedback service. See [Exercise 2](exercise-2.md) for participant work and reflection.
