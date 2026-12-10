# MarketBites — MVP development exercise

A hands-on exercise for **Building MVPs with AI — Minimal Viable Stack**, using **MarketBites**, a food-and-drink market review app.

## Exercises

1. **[Build and deploy](specs/exercise-1.md):** start with a persistent Hello World counter, then build MarketBites with stand browsing and ratings.
2. **[Extend and learn](specs/exercise-2.md):** extend the app and evaluate what it tells you about your product hypothesis.

The [learning modules spec](specs/mvp-learning.md) describes the feedback, activity tracking and dashboard integrations.

The goal is not just working software, but learning whether the product is useful.

## MarketBites reference app

**Live core:** https://market-bites.applet.works

**Live learning:** https://market-bites-learning.applet.works — [dashboard](https://market-bites-learning.applet.works/learning)

**MarketBites** helps visitors explore 17 food-and-drink stands in Bonn through maps, photos, favorites, taste and atmosphere ratings, and price reports. Visitors can rate stands without an account and update their ratings using a browser cookie.

Two variants share the same product code:

- **Core — MarketBites Core:** browsing and ratings.
- **Learning — MarketBites with Learning:** core plus feedback, activity tracking and a learning dashboard.

**Status on `main`:** both variants have entry points and build commands. The feedback and learning modules are implemented on the `learning` branch but have not yet been merged.

### Quick start

Requires Node.js 22.13+ and the [Applet.one CLI](https://applet.one).

```sh
cd apps/marketbites
npm ci
npm run dev
# http://127.0.0.1:8787
```

See the [app README](apps/marketbites/README.md) for CLI installation, variant selection, testing and deployment instructions.

Before publishing your own copy, review image permissions and replace the operator details and legal notices.

## Hello World examples

Start with a shared SQLite counter and a **+1** button. Each example includes local and deployment commands:

- [Railway](apps/helloworld-railway/README.md)
- [Fly.io](apps/helloworld-fly/README.md)
- [Applet.one](apps/helloworld-applet/README.md)
- [Cloudflare Durable Objects](apps/helloworld-durable-objects/README.md)

## Stack and deployment

Use **JavaScript + embedded SQLite**, with no separate database service. Choose one deployment target and keep it throughout the exercises:

- **Railway or Fly.io:** Bun with SQLite on persistent storage.
- **Applet.one or Cloudflare Durable Objects:** platform-managed JavaScript and SQLite.

The provided MarketBites app and current learning-module implementation target **Applet.one**. The four-target choice applies to the exercises; ready-to-run Hello World examples are available for each target.

See [Exercise 1](specs/exercise-1.md#architecture-and-deployment-choice) for setup and requirements.

## Repository layout

```text
apps/
  helloworld-railway/         # Bun + persistent-volume SQLite
  helloworld-fly/             # Bun + persistent-volume SQLite
  helloworld-applet/          # Applet.one managed SQLite
  helloworld-durable-objects/ # Cloudflare Durable Object SQLite
  marketbites/                # Shared product with core/learning variants
specs/                       # Exercise requirements and application concept
```

Each app is self-contained, with its own dependencies, commands and deployment configuration. Run application commands from its directory.
