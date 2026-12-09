# Exercise 2 — Complete and evaluate the MVP

**Baseline:** 30 minutes: 25 minutes of implementation and verification, followed by 5 minutes of reflection. Extend Exercise 1 using prepared reusable components.

**Domain update:** MarketBites replaces HorseMatch. The candidate workflow below is a proposal for the new domain, not a finalized replacement feature checklist. See [the application concept](market-reviews.md).

## Learning goal

Treat an MVP as a minimal product used to test a meaningful hypothesis with its intended audience—not a feature-count target. Choose the uncertainty, decide what evidence would change your mind, and then select the smallest workflow that can produce that evidence. Minimize scope, implementation effort, architectural complexity and operational overhead without sacrificing trustworthy behavior.

Completing an authenticated, instrumented workflow demonstrates implementation and measurement capabilities. Workshop activity alone does not validate customer demand.

## Hypothesis and limits

**Candidate hypothesis — decision required:** Visitors to a food-and-drink market will consult stand ratings to help choose where to eat or drink and contribute ratings after visiting stands.

This combines discovery and contribution; choose which uncertainty the experiment should address first. Rating submissions and page views alone cannot establish that visitors found better food, acted on recommendations or would return. Define the intended audience, recruitment, measurement period, success threshold and evidence of usefulness before finalizing scope. Interviews or follow-up observations may be needed.

Choose the smallest experiment that answers the question. Authentication serves the course's integration learning objective, but its necessity for a real market experiment must be justified rather than assumed.

## Candidate workflow — decision required

- Browse the seeded stands and persisted rating summaries.
- Sign in through a prepared authentication component.
- Submit or edit an owned 1–5-star stand rating.
- Enforce per-user authorization on rating mutations.
- Inspect hypothesis-linked events and submit feedback through prepared components.

A proposed simplification is **one rating per authenticated user per stand**, editable by that user. No stand-owner accounts, marketplace transactions, messaging or moderation system are implied. Decide final ownership and edit semantics before implementation.

Retain the course's integration objectives: prepared authentication, per-user authorization, hypothesis-linked analytics and persistent deployed behavior. Continue with JavaScript + embedded SQLite on the target selected for Exercise 1: **Bun + Railway, Bun + Fly.io, Applet.one, or Durable Objects**. Participants implement one target, not all four; switching targets is outside the timebox.

Prepare runtime-compatible authentication, authorization, analytics and feedback integrations, schema upgrades and a known-good checkpoint for each target. Keep domain rules and acceptance checks shared, but verify each target's identity/session handling, SQL constraints, transaction behavior and event consistency. An external identity provider may be a dependency; it must not replace the embedded application database with a separate database service.

## Data and trust boundaries

Exercise 1 deploys a shared counter and then MarketBites Basic with unowned rating submissions, without accounts or browser identities. Introduce authenticated ownership as an explicit schema/workflow change.

- Keep unowned demo ratings separate from authenticated ratings, or reset them through a documented preparation step. Never silently assign them to the first signed-in account.
- Define whether demonstration summaries include unowned ratings; synthetic submissions must remain distinguishable from measured usage.
- The Hello World counter is a teaching artifact, not user-owned application data.
- Resolve the owner from verified authentication, never a client-supplied user identifier.
- Public summaries must not expose private account identifiers or authentication data.
- Enforce the proposed user/stand uniqueness rule and score constraints in the database; handle retries without duplicate rows or inflated business events.
- Define consistent domain-write/event behavior. Embedded events may share a transaction; an external event sink requires an explicit failure/retry policy.

## Candidate acceptance scenario

These checks apply if the owned-rating workflow is retained. Revise them together with the hypothesis, data model and event definitions if a different flow is selected.

1. User A signs in and rates a seeded stand.
2. A can edit their own rating; it remains one rating rather than adding a second contribution.
3. User B signs in separately and rates the same stand; the summary reflects both users' ratings.
4. B cannot edit or delete A's rating by spoofing ownership or changing an API identifier. Unauthenticated rating mutations are rejected.
5. Invalid scores, unknown stands and duplicate retries do not corrupt rows or summaries.
6. Refreshing and a normal redeployment preserve ratings and ownership.
7. Required events are inspectable without credentials, contact details or free-text feedback in event properties.
8. Feedback is available through the prepared component; private feedback is not publicly readable.

## Instrumentation and learning

Proposed events, subject to the selected hypothesis and workflow:

| Event | Interpretation | Trigger |
| --- | --- | --- |
| `user_registered` | Participation in the authenticated experiment | Successful first account creation |
| `stand_viewed` | Discovery activity, not proof of a physical visit | Stand details actually shown; define repeat policy |
| `rating_created` | Contribution of an experience rating | New owned rating persisted |
| `rating_updated` | Revision of an existing contribution | Changed score persisted |

Prefer server-side mutation events after successful writes. Define retry deduplication and separate synthetic/demo data from actual usage. Fetching an API resource does not necessarily mean a person viewed it. Ratings do not prove a stand was visited; this demo has no purchase or visit verification.

Distinguish raw events, rating records and distinct contributors. A true funnel needs a defined cohort, time window and stage ordering. Do not copy the old HorseMatch dashboard fixture or present invented results as measured evidence.

## Participant workflow and timebox

| Minutes | Activity |
| --- | --- |
| 0–4 | Review the hypothesis, evidence plan, agreed scope and component contracts |
| 4–15 | Integrate the prepared authenticated workflow |
| 15–21 | Verify authorization, retries and rating summaries using two accounts |
| 21–25 | Deploy; verify persistence and recorded events |
| 25–30 | Reflect on evidence, remaining uncertainty and the next experiment |

Prepare test accounts and fixtures before the clock starts. Rehearse implementation and verification within 25 minutes for each target. If rehearsal fails, explicitly revise preparation, scope or duration rather than silently dropping correctness checks or the closing reflection.

## Closing reflection — final 5 minutes

- What hypothesis is this workflow intended to test, and with whom?
- What did the workshop checks demonstrate, and what remains uncertain about real usage?
- What evidence would justify continuing, changing direction or stopping?
- What is the smallest next experiment? It need not add features.
- Which architectural constraint is worth keeping, and what evidence would justify changing it?

## Outcome and boundaries

A deployed, persistent, authenticated and instrumented teaching workflow, plus a brief explanation of its hypothesis, evidence limits and next experiment. Software completion alone does not establish validated learning.

Payments, orders, stand administration, verified visits, advanced recommendations, native mobile apps, separate database services and multi-target deployment are outside the candidate scope. Written reviews, multiple rating dimensions, maps and moderation remain optional future decisions—not implicit requirements.

Sharing with real users requires security/privacy review, appropriate abuse controls, retention/deletion policies and operational readiness. Review reference-code/asset reuse rights and use operator-specific legal notices; finishing the exercise is not that review.

Open: final hypothesis and evidence plan, confirmation of the authenticated rating flow, prepared-versus-participant work, authentication choice, edit semantics, demo-data reset policy, analytics storage/viewer, event retention, learning thresholds and feedback interface.
