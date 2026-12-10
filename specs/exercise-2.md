# Exercise 2 — Extend and learn

**Time:** 30 minutes: 25 minutes of integration and verification, then 5 minutes of reflection.

## Goal

Extend a working product through small, explicit module boundaries. Collect evidence about whether visitors find MarketBites useful when choosing a food or drink stand.

Activity counts alone do not prove usefulness. Workshop activity is demo data, not validation of customer demand.

## What to integrate

Start from a prepared MarketBites checkpoint and add two local modules:

- **Feedback:** a Yes/No usefulness prompt with optional text, stored in SQLite.
- **Learning:** stand-view and rating-creation events, plus a public demo `/learning` dashboard combining activity and feedback.

The **core** variant remains the browsing-and-rating product. The **learning** variant composes that same product with both modules. See the [module spec](mvp-learning.md) for contracts and verification rules.

No authentication or new rating-ownership model is required. Feedback is publicly visible; use demo data and do not enter personal or sensitive information.

## Preparation

The prepared reference targets **Applet.one**. Supply the shared product, core/learning entry points, module internals, schema upgrades and a working checkpoint before the clock starts. Participants connect the modules rather than build an extension framework.

For participants continuing an Exercise 1 build on another target, prepare compatible module adapters and a checkpoint in advance. Keep the existing rating model: append-only submissions remain append-only; in the reference app, edits must not count as new ratings.

## Steps and timebox

| Minutes | Activity |
| --- | --- |
| 0–4 | Review the learning question and compare core/learning compositions |
| 4–15 | Mount feedback and connect detail-open and rating-creation signals |
| 15–21 | Compose the dashboard and verify retries, counts and persistence |
| 21–25 | Deploy and check the recorded evidence |
| 25–30 | Reflect on the evidence and next experiment |

## Done when

- Core still works without the modules.
- Feedback can be submitted and appears in the demo dashboard.
- Opening details records a view; saving a new rating records a creation.
- Rerenders, event retries, failed ratings and rating edits do not inflate counts.
- Ratings and their creation events commit or roll back together.
- Existing ratings are preserved, not backfilled as new activity.
- Feedback and events survive refresh and normal redeployment.

## Reflection

- What did the counts demonstrate, and what remains uncertain about usefulness?
- What do direct responses add, and whose perspective might be missing?
- Which integration points touched the product? Could feedback be reused elsewhere?
- What evidence would change your product decision, and what is the smallest next experiment?
