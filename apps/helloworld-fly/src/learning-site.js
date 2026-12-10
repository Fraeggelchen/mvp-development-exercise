// Learning variant: the same product as core (site.js) plus the feedback and learning modules.
import { createApp } from "./app.js";
import { createStore } from "./store.js";
import { createMarketApp } from "./market-app.js";
import { createMarketStore } from "./market.js";
import { json, sendAsset, createWriteLimiter, readJsonWrite, tooManyWrites } from "./http.js";
import { createFeedback } from "./modules/feedback.js";
import { feedbackWidget, feedbackCss, feedbackClient } from "./modules/feedback-ui.js";
import { createLearning, learningReport } from "./modules/learning.js";
import { eventsClient, eventsSlot, dashboardPage, dashboardCss, dashboardClient } from "./modules/learning-ui.js";

const html = "text/html; charset=utf-8";
const js = "text/javascript; charset=utf-8";
const css = "text/css; charset=utf-8";

export function createLearningSite(db, options = {}, { withFeedback = true } = {}) {
  const { now = Date.now } = options;
  const counter = createApp(createStore(db), options);
  let learning;
  // Integration point 2: synchronous callback inside the rating transaction.
  const marketStore = createMarketStore(db, {
    onRatingCreated: (standId) => learning.recordRatingCreated(standId),
  });
  learning = createLearning(db, {
    isStand: (id) => marketStore.getStand(id) !== null,
    standName: (id) => marketStore.getStand(id)?.name ?? id,
  });
  const feedback = withFeedback ? createFeedback(db) : null;
  // Integration points 1 and 3: the UI slot carries the event sender and the feedback widget,
  // which listen to the product's browser signals.
  const market = createMarketApp(marketStore, {
    ...options,
    pageSlot: eventsSlot + (feedback ? feedbackWidget : ""),
  });

  // Same protections as ratings; separate budgets so feedback cannot starve views.
  const allowFeedback = createWriteLimiter({ now, writesPerMinute: options.feedbackPerMinute ?? 20 });
  const allowEvent = createWriteLimiter({ now, writesPerMinute: options.eventsPerMinute ?? 240 });
  const assets = {
    "/learning": [dashboardPage, html],
    "/learning.css": [dashboardCss, css],
    "/learning.js": [dashboardClient, js],
    "/learning-events.js": [eventsClient, js],
    ...(feedback ? { "/feedback.css": [feedbackCss, css], "/feedback.js": [feedbackClient, js] } : {}),
  };
  const routes = {
    "/api/learning": "GET",
    "/api/events": "POST",
    ...(feedback ? { "/api/feedback": "POST" } : {}),
  };

  async function modules(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const asset = Object.hasOwn(assets, path) ? assets[path] : null;
    const allowed = asset ? "GET, HEAD" : Object.hasOwn(routes, path) ? routes[path] : null;
    if (!allowed) return null;
    try {
      if (!allowed.split(", ").includes(request.method)) {
        return json({ error: "Method not allowed." }, 405, { Allow: allowed });
      }
      if (asset) return sendAsset(request, ...asset);
      if (path === "/api/learning") return json(learningReport({ learning, feedback }));

      const { body, response } = await readJsonWrite(request, url, { maxChars: path === "/api/feedback" ? 4096 : 512 });
      if (response) return response;
      if (path === "/api/feedback") {
        if (!allowFeedback()) return tooManyWrites("feedback submissions");
        const result = feedback.submit(body);
        return result.error ? json({ error: result.error }, 400) : json({ ok: true }, 201);
      }
      if (!allowEvent()) return tooManyWrites("events");
      const result = learning.recordView(body);
      if (result.status === "invalid") return json({ error: result.error }, 400);
      if (result.status === "conflict") return json({ error: result.error }, 409);
      return json({ ok: true, replayed: result.status === "replayed" }, result.status === "created" ? 201 : 200);
    } catch (error) {
      console.error("Learning request failed:", error);
      return json({ error: "Learning features are unavailable. Please try again." }, 500);
    }
  }

  return async (request) => (await modules(request)) ?? (await market(request)) ?? counter(request);
}
