# MarketBites — market review application

**App name and brand:** MarketBites. This replaces HorseMatch as the example application for this project.

## Concept

Help visitors discover and review food-and-drink stands at a market: street-food markets, farmers' markets, festivals or Christmas markets. The application is not specific to Glühwein or alcoholic drinks.

The initial version covers **one market per deployment**, with several seeded stands offering food, drinks or both. Supporting multiple markets is a possible later extension, not an Exercise 1 requirement.

## Reference application

Local reference: `/Users/mdl/workspace/applet-one/internal-examples/bonner-gluehwein`.

The reference is a mobile-first Bonn market app with stand listings/details, 1–5-star ratings for Glühwein and atmosphere, optional price reports, search, filters, rankings, maps, galleries and browser-based editable votes. Its backend uses embedded SQLite through Applet/Durable Objects; its frontend uses Preact + TypeScript.

Borrow the useful core—discover stands, submit ratings, display persisted summaries—not the complete feature set or its platform-specific implementation. The exercise remains JavaScript + embedded SQLite across four selectable deployment targets. Preact, TypeScript, Leaflet and the reference's build/media pipeline are not required.

## First implementation baseline

The original app has been copied into this repository and deployed separately at https://market-bites.applet.works (`market-reviews-exercise`, Applet workspace `demo`). It is now branded **MarketBites**, with general food-and-drink labels. It retains the original Bonn stand data and features, including browser voting cookies and editable ratings. This is not yet the simplified implementation below. The hosting identifier remains `market-reviews-exercise` to preserve the existing deployment and database. The app lives in [`apps/marketbites-reference/`](../apps/marketbites-reference/); see its [README](../apps/marketbites-reference/README.md) for run/deploy instructions and the project [README](../README.md) for validation results.

## Proposed Exercise 1 scope

- Seed a small collection of fictional stands with name, description, location within the market and category: food, drinks or both.
- List stands and let visitors select a stand.
- Submit one overall **1–5-star rating of the stand's food/drink experience**. Ratings attach to a stand, not to individual menu items.
- Show the number of submitted ratings and their average for each stand.
- Show “No ratings yet” rather than inventing a score.

Example fictional stands: a dumpling kitchen, a coffee cart, a lemonade stand and a bakery. Photos are optional; use owned/licensed assets or simple placeholders, not unreviewed copies of the reference's photographs.

### Deliberately simple submission model

Exercise 1 has no accounts, cookies, browser identities or ownership. Each deliberate submission is a new rating; one person can submit more than once. Counts describe **submissions, not distinct visitors**. This is a teaching demo, not a trustworthy public ranking system.

Disable duplicate clicks while a request is pending. Reusing the same submission identifier on a retry must not insert another row. This is request deduplication, not proof of a unique reviewer. Do not silently retry uncertain writes with a new identifier.

No free-text review, price reporting, separate atmosphere score, maps, geolocation, galleries, favorites, leaderboards or live data import in the first exercise. Those features would obscure the initial JavaScript + database lesson.

## Later scope — decision required

Exercise 2 can introduce authenticated reviewers, ownership of ratings, authorization and hypothesis-linked analytics. A candidate flow is sign in → browse stands → submit or edit own rating → inspect persisted summaries and events.

Choose the exact hypothesis and evidence plan before finalizing that workflow. Further rating dimensions, written reviews, moderation, filters and multi-market support are possible extensions, not agreed requirements.

## Reuse and publication boundaries

The reference is an inspiration and implementation reference, not a verified cross-platform starter. Confirm reuse rights before copying code or assets. Do not copy its operator details, privacy notices, imported business data or source-specific legal assumptions into this project. Use synthetic fixtures for the exercises and keep workshop activity separate from real-user evidence.
