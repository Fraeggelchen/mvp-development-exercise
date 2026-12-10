# MarketBites — Modular MVP learning features

Extend `apps/marketbites/` with two small modules: **feedback** and **learning**. Use the existing JavaScript + SQLite stack on Applet.one only for now. No external analytics service, separate services or plugin framework.

The exercise is not just to add features: choose the evidence needed, then integrate that capability through small, explicit boundaries without tangling it into the core product.

## Learning question

Do visitors find MarketBites useful when choosing a food or drink stand?

Track browsing and contributions, then ask visitors directly. Activity alone does not prove usefulness. Before running a real experiment, define the intended audience, measurement period and evidence that would change the product decision. Workshop activity is demo data, not validation of customer demand.

## Core and learning versions

Provide two explicit compositions within `apps/marketbites/`:

- **Core (MarketBites Core):** the existing browsing and rating product, without feedback, event tracking or the learning dashboard.
- **Learning (MarketBites with Learning):** the same product plus the feedback and learning modules. This variant is equipped to collect and inspect evidence; instrumentation alone does not make it a validated MVP.

Share the product implementation rather than copying the app. Keeping or removing existing maps, galleries and favorites is a separate scope decision; core does not automatically mean a stripped-down workshop app.

Select server and client entry points at build time, with commands such as `dev:core`, `dev:learning`, `build:core` and `build:learning`. Do not scatter runtime `mvpEnabled` checks throughout product code. A core build must not mount module routes or UI, initialize module tables, or record learning events.

Build and deploy either variant. Upgrading an existing core deployment to learning must preserve ratings. Separate side-by-side deployments are optional, not part of the exercise requirements. In a learning deployment, core and modules share one database—not separate services.

### Dependency and readability guardrails

- Keep one package, one `package.json`, one lockfile and one installation for both variants.
- Use local modules and direct imports; no workspace packages, publishing or version coordination is needed.
- Reuse the current runtime, Preact and build tooling. Add no external runtime dependencies unless clearly necessary.
- Share product behavior, UI, validation, abuse controls and core tests.
- Allow a little repeated composition, deployment configuration and variant-specific testing when that is easier to read than an abstraction.
- Extract only what the compositions need. Do not introduce a schema layer, dependency-injection library or generic extension framework just to support two variants.

## Module boundaries

- **Feedback** owns its prompt, submission endpoint, validation, SQLite schema and reporting interface. It does not depend on stands, ratings or the learning module.
- **Learning** owns activity recording, event deduplication, activity queries and the learning dashboard. It receives explicit signals from MarketBites and reads feedback through the feedback module's reporting interface—not by querying its tables directly.
- **The host app** composes the modules, mounts routes and UI, supplies storage and reuses the app's existing request protections. No dashboard authentication or authorization is required for this exercise.

Both modules share the existing SQLite database. Each owns its schema setup, which must safely upgrade an existing deployment without resetting ratings. Keep rating and event writes within the same transaction boundary; modularity must not weaken consistency.

Suggested layout:

```text
apps/marketbites/
  src/
    core.js                  # core server composition
    learning.js              # core + feedback + learning composition
    core/
      app.js                 # shared product behavior and protections
    modules/
      feedback.js
      learning.js
  client/
    core.tsx                 # core client composition
    learning.tsx             # product + tracking, feedback and dashboard
    core/
      app.tsx                # shared product UI
    modules/
      feedback-prompt.tsx
      learning-page.tsx
```

Treat this layout as illustrative, not a requirement to split every function into its own file. Keep entry points short enough that readers can see what the learning variant adds without inspecting all module internals.

Use small functions or objects with explicit dependencies. Product code must not import feedback or learning. Expose only the named integration points needed here: a detail-open callback, a rating-creation callback and a place to mount the feedback UI. Core uses no-op defaults; the learning composition supplies the module implementations. The rating-creation callback must run synchronously inside the rating transaction, not in the background after commit.

No generic event bus, module loader or independent module deployment is required.

## 1. Integrate the feedback module

### Visitor experience

- Add a “Was this useful?” prompt with **Yes / No** and optional text (maximum 500 characters).
- Use one form: choose Yes / No, optionally enter text, then press Submit. Send through `POST /api/feedback`.
- Disable Submit while sending. On failure, keep the input and allow a manual retry; no automatic retries or feedback deduplication are required.
- Store the answer, text and server timestamp in SQLite.
- Show a thank-you message or a clear retryable error.
- No account or contact details required. Ask users not to include personal information.

### Module contract

- Accept the app's SQLite access as an explicit dependency.
- Expose submission behavior and reporting functions for Yes / No totals and recent text responses.
- Keep validation and storage inside the module; the host handles HTTP routing and shared protections.
- Keep the prompt self-contained so the host can render it without changing rating logic.
- Supply responses to the demo dashboard through the reporting interface. No separate feedback browser is needed.

Feedback must work when the learning module is not mounted. Removing the feedback prompt must not break browsing, ratings or activity recording.

## 2. Integrate activity recording through the learning module

Record only two events:

| Event | When | Properties |
| --- | --- | --- |
| `stand_viewed` | A stand's detail view is opened | Stand ID |
| `rating_created` | A new rating is successfully saved | Stand ID |

### Integration points

- When stand details are actually shown, send `stand_viewed` through `POST /api/events`. A resource fetch alone is not a view. Reopening details counts as a new view; rerenders and retries do not.
- At the rating-write boundary, call the learning module explicitly to record `rating_created` in the same SQLite transaction as the new rating.
- The current app can update an existing visitor/stand rating. Detect creation versus edit; rating edits and failed submissions do not create `rating_created` events.
- If event persistence fails during rating creation, roll back both writes and return a retryable error. A retry of an already committed rating must not create another creation event.
- View-tracking failures must not block browsing. Any retry reuses the original event ID.

### Module contract

- Accept SQLite access and stand-ID validation as explicit dependencies.
- Store an event ID, event name, stand ID and server timestamp.
- Enforce event-ID uniqueness in SQLite; retrying the same event must not increase its count.
- Validate event names and stand IDs. The public endpoint accepts only `stand_viewed`; clients cannot manufacture `rating_created` events through it.
- Do not store IP addresses, cookies, account identifiers or feedback text in events.
- Expose reporting queries for activity totals and most-viewed stands.
- Do not read the ratings table to reconstruct activity or backfill existing ratings as new events.

## 3. Compose the learning dashboard

Add a public demo `/learning` page with:

- Total stand views and new ratings recorded since tracking was added.
- Most-viewed stands.
- Feedback totals: Yes / No, plus the latest 20 non-empty text responses, with answer and timestamp. No pagination.
- A short reminder: “Counts are actions, not unique visitors. Workshop activity is demo data.”

Use simple totals and tables, not charts. The dashboard uses the learning module's activity queries and the feedback module's reporting interface. Pass the feedback reporting dependency explicitly; feedback does not import or call learning. If feedback is not mounted, omit that section without breaking activity reporting.

The page and its data endpoints require no login. Clearly state that submitted feedback is visible on the demo dashboard and must not contain personal or sensitive information. Use workshop/demo data only. Render feedback text as plain text, never as HTML.

## Prepared components and participant work

Prepare the shared product extraction, core/learning entry points, build selection, module internals, schema upgrades and a known-good checkpoint before the exercise. This structural preparation is not participant work. Verify the build, deployment and transaction behavior on Applet.one; other targets are out of scope.

Participants:

1. Review the learning question, compare the core and learning compositions, and inspect the module contracts.
2. Mount the feedback endpoint and prompt using the app's shared protections.
3. Connect the detail-open signal and transactional rating-creation signal.
4. Compose the demo dashboard from the two reporting interfaces.
5. Verify behavior, deploy and reflect on what the evidence can and cannot establish.

Keep integration points visible and small. Do not turn the exercise into extracting the entire existing app into a framework.

## Done when

- Both core and learning build and run from the same package and lockfile.
- Shared browsing and rating checks pass against both versions; learning-specific checks verify feedback, tracking and dashboard reporting.
- Core exposes no feedback/event/dashboard routes or UI and creates no module tables or events on a fresh database.
- Core product code does not import the learning or feedback modules; the learning entry points make their integration explicit.
- Opening stand details records one view; submitting a new rating records one creation.
- Rerenders, rating edits and failed submissions do not create extra activity.
- Retrying the same event does not increase its count.
- Rating creation and its event commit or roll back together; retrying a committed rating does not add another creation event.
- Tracking failures do not prevent browsing, and feedback remains usable without learning mounted.
- Removing the feedback prompt does not break ratings or activity recording; omitting feedback reporting does not break the activity dashboard.
- Feedback appears in the dashboard and survives refresh and normal redeployment.
- Dashboard totals match stored events; existing ratings are not backfilled as new activity.
- The demo dashboard works without login, and the feedback form clearly explains that responses are publicly visible.
- Invalid input is rejected; public write endpoints use the app's existing abuse controls, including applicable request-size, origin and rate-limit checks.
- Existing ratings survive module schema upgrades.

## Closing reflection

- What did the activity counts demonstrate, and what remains uncertain about usefulness?
- What do the direct responses add, and who might be missing from those responses?
- Which integration points touched the core product, and why?
- Could feedback be reused in another app without carrying rating logic with it?
- What is the smallest next experiment? It need not add features.

## Not now

Unique-user tracking, funnels, A/B tests, feature flags, external analytics, a general-purpose admin panel, a generic event bus, a plugin system, separate module deployments, additional deployment targets, dashboard authentication, retention/deletion features and feedback retry deduplication.

This is a principles-focused exercise, not a production-ready feedback service. Real-user deployment requires a separate security/privacy review; do not collect private feedback through this public demo dashboard.
