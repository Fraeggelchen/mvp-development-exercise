# MarketBites — Product concept

MarketBites helps visitors choose food-and-drink stands at a market, festival or similar event. Visitors browse stands, consult ratings and contribute their own experiences.

## Core experience

- Explore one market's stands, with names, descriptions and locations.
- Open a stand to see details and rating summaries.
- Submit a rating and see it reflected in the stored summary.

The reference app in [`apps/marketbites/`](../apps/marketbites/) includes 17 Bonn stands, photos, maps, favorites, taste and atmosphere ratings, and optional price reports. Ratings are editable within the same browser, without an account.

[Exercise 1](exercise-1.md) uses a smaller model: fictional stands and one overall 1–5-star rating per submission. It does not require the reference app's extra features or browser-based ownership.

## Learning question

Do visitors find MarketBites useful when choosing a food or drink stand?

The **learning variant** adds feedback, activity tracking and a dashboard to the shared product. Counts show actions, not unique visitors or proof of usefulness; direct feedback adds another perspective.

[Exercise 2](exercise-2.md) covers integrating these capabilities. The [module spec](mvp-learning.md) defines their boundaries and behavior.

## Scope

Use JavaScript + embedded SQLite, with one market per deployment. Accounts, payments, stand administration and multiple markets are outside these exercises.

Use fictional data for participant builds. Before publishing a copy of the reference app, review image permissions and replace operator details and legal notices.
