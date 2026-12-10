# MarketBites — MVP development exercise

A food-and-drink market review app branded **MarketBites**, the example application for **Building MVPs with AI — Minimal Viable Stack**.

The intended exercise generalizes `/Users/mdl/workspace/applet-one/internal-examples/bonner-gluehwein` to food-and-drink stands at any market—not just Glühwein. See [the application concept and scope](specs/marketbites.md).

## Repository layout

```text
apps/
  helloworld-railway/        # Bun + persistent-volume SQLite
  helloworld-fly/            # Bun + persistent-volume SQLite
  helloworld-applet/         # Applet.one managed SQLite
  helloworld-durable-objects/ # Cloudflare Durable Object SQLite
  marketbites/               # Shared app with core/learning variants, Applet.one deployment and docs
specs/                    # Exercise requirements and application concept
README.md                 # Course overview
```

Each app is self-contained, with its own dependencies, build/test commands and deployment configuration. Run application commands from its directory. The four Hello World counters are implemented; the simplified MarketBites exercise app is not yet implemented.

## Hello World counters

Choose one: [Railway](apps/helloworld-railway/README.md), [Fly.io](apps/helloworld-fly/README.md), [Applet.one](apps/helloworld-applet/README.md) or [Cloudflare Durable Objects](apps/helloworld-durable-objects/README.md). Each app's README has local and deployment commands.

All four use the same UI and API: `GET /api/counter` and `POST /api/counter/increment`. The counter is shared, initialized only once and incremented atomically in SQLite. No accounts, cookies or separate database service. Cross-origin browser writes are rejected; a per-instance 120-writes/minute limit provides basic demo protection, not production-grade abuse prevention.

Validation: 24 API/storage tests passed; all four actual local runtimes passed browser increment, refresh, second-browser, mobile-layout and process-restart persistence checks. Applet/Cloudflare dry-run builds and Fly configuration validation passed. Public deployments and provider-side redeployment persistence checks are still pending.

## First deployed version: original app baseline

**Live:** https://market-bites.applet.works

This repository now includes a copy of the original Bonn Glühwein app, deployed separately through Applet.one as `market-reviews-exercise` in workspace `demo`. The original application and its live database are untouched. No original runtime state, credentials or Git history were copied.

The app is branded **MarketBites**, with food-and-drink wording throughout the interface and legal-page headers. It retains the original 17 Bonn stands, imported images, taste/atmosphere ratings, price reports, browser voting cookies, maps, favorites and galleries. It is **not yet the simplified exercise implementation** described below. The separate Hello World apps cover all four deployment targets; this reference app remains Applet.one-only.

The app lives in [`apps/marketbites/`](apps/marketbites/). Its [README](apps/marketbites/README.md) covers running, testing and deploying a workshop copy, including the **core** (MarketBites Core) and **learning** (MarketBites with Learning) variants. The learning variant adds persisted feedback, activity events and a public demo `/learning` dashboard; core keeps browsing and ratings only. Imported asset permissions and copied operator/legal notices still need review before publishing your own copy.

### Run and deploy

Requires Node.js 22.13+ and Applet CLI (validated here with 0.4.7).

```sh
cd apps/marketbites
npm ci
npm run dev
# http://127.0.0.1:8787
```

```sh
npm run typecheck
npm test
# Install browsers first if needed: npx playwright install chromium webkit
npm run test:browser
applet build --dry-run
npm run deploy
```

`npm run deploy` builds before publishing. Do not use `--sync-source`: the embedded media bundle is intentionally larger than the editable-source service supports. Keep the `APPLET_STATE` binding, `AppletState` class and object name `default` stable across redeployments to preserve this app's data. Re-running `npm run dev` rebuilds frontend changes.

Validation: type checking, 16 API tests and 15 browser tests passed. The copied map tests contained stale 15-marker expectations; they now match the existing 17 mapped stands. Live read-only checks passed for health, the 17-stand API, legal pages and mobile rendering; no production test votes were submitted.

## Exercise specifications

- [Exercise 1: deploy Hello World, then MarketBites Basic](specs/exercise-1.md)
- [Exercise 2: complete and evaluate the MVP](specs/exercise-2.md)
- [MVP learning features: feedback, events and dashboard](specs/mvp-learning.md)

An MVP is a minimal product used to test a meaningful hypothesis with its intended audience. Exercise 1 teaches how to build a deployed, persistent application; Exercise 2 connects a proposed workflow and its instrumentation to a learning goal. Completing the software alone does not validate the hypothesis.

## Exercise 1: two stages

1. **Deploy a database-backed Hello World:** a shared counter with a **+1** button, stored in SQLite. Verify that it survives refresh and redeployment.
2. **Build and deploy MarketBites Basic:** browse seeded food-and-drink stands, submit a simple 1–5-star rating and display persisted averages and submission counts. No accounts, cookies, sessions or per-user state; submissions are not verified unique reviewers. This simplified rating model is proposed for the first exercise.

Both stages use the same selected target and may reuse the same public URL. Keep source checkpoints and verification records for both. The proposed 30-minute split is 10 minutes for Hello World and 20 minutes for MarketBites, with tooling and account setup completed beforehand.

## Stack and deployment choice

Both exercises use **JavaScript + embedded SQLite**. Participants choose **one of four deployment targets** and keep it for both exercises:

| Deployment path | Target choices |
| --- | --- |
| Bun application + SQLite on persistent storage | Railway or Fly.io |
| Platform-managed JavaScript application + embedded SQLite | Applet.one or Durable Objects |

All four targets share the same application requirements and acceptance checks. Runtime integration, storage configuration and deployment instructions are target-specific; participants do not implement or deploy all four. No separate database service is in scope. See [Exercise 1](specs/exercise-1.md#architecture-and-deployment-choice) for the architecture constraints and preparation requirements.

The course slides and agenda live separately in:
`~/workspace/tavon-ai/training/minimal-viable-stack`.

Those separate materials still need reconciliation with this project's replacement of HorseMatch and its four selectable deployment targets. No changes to the reference application or course repository are included here.
