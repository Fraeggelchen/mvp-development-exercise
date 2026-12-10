import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeSite, makeLearningSite } from "./adapter.js";
import { dashboardClient, eventsClient } from "../src/modules/learning-ui.js";
import { feedbackClient } from "../src/modules/feedback-ui.js";

const STAND = "golden-dumpling";
const OTHER = "fizz-and-pine";
const request = (app, path, options) => app(new Request(`https://learning.test${path}`, options));
const post = (app, path, body, headers = {}) => request(app, path, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const rate = (app, standId, score, submissionId = randomUUID()) =>
  post(app, `/api/stands/${standId}/ratings`, { score, submissionId });
const view = (app, standId, id = randomUUID(), name = "stand_viewed") =>
  post(app, "/api/events", { id, name, standId });
const report = async (app) => (await request(app, "/api/learning")).json();
const tables = (db) => db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name").all().map((r) => r.name);
const count = (db, sql, ...args) => db.prepare(sql).get(...args).n;
function setup(t, options, modules) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  return { db, app: makeLearningSite(db, options, modules) };
}

test("core mounts no module UI or routes and creates no module tables", async (t) => {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  const core = makeSite(db);
  const page = await (await request(core, "/")).text();
  assert.doesNotMatch(page, /fb-toggle|feedback\.js|learning-events\.js/);
  for (const path of ["/learning", "/learning.js", "/feedback.js", "/api/learning"]) {
    assert.equal((await request(core, path)).status, 404, path);
  }
  assert.equal((await view(core, STAND)).status, 404);
  assert.equal((await post(core, "/api/feedback", { answer: "yes" })).status, 404);
  assert.deepEqual(tables(db), ["counter", "ratings", "stands"]);
  // Rating still works in core with the no-op callback.
  assert.equal((await rate(core, STAND, 4)).status, 201);
});

test("learning mounts the widget, event sender, dashboard and module tables", async (t) => {
  const { db, app } = setup(t);
  const page = await (await request(app, "/")).text();
  assert.match(page, /id="fb-toggle"/);
  assert.match(page, /Hilft dir das\?/);
  assert.match(page, /öffentlich im <a href="\/learning">Demo-Dashboard<\/a>/);
  assert.match(page, /<script src="\/learning-events\.js" defer><\/script>/);
  const dashboard = await (await request(app, "/learning")).text();
  assert.match(dashboard, /Zählungen sind Aktionen, keine Personen\./);
  for (const path of ["/learning.js", "/learning.css", "/learning-events.js", "/feedback.js", "/feedback.css"]) {
    assert.equal((await request(app, path)).status, 200, path);
  }
  assert.deepEqual(tables(db), ["counter", "events", "feedback", "ratings", "stands"]);
  assert.equal((await request(app, "/api/counter")).status, 200);
});

test("stand views: each view counts, retries with the same ID count once, invalid events are rejected", async (t) => {
  const { db, app } = setup(t);
  const id = randomUUID();
  assert.equal((await view(app, STAND, id)).status, 201);
  const retry = await view(app, STAND, id);
  assert.equal(retry.status, 200);
  assert.equal((await retry.json()).replayed, true);
  assert.equal((await view(app, STAND)).status, 201); // reopening is a new view
  assert.equal((await view(app, OTHER)).status, 201);
  assert.equal((await view(app, OTHER, id)).status, 409); // same ID, different payload

  assert.equal((await view(app, STAND, randomUUID(), "rating_created")).status, 400);
  assert.equal((await view(app, STAND, randomUUID(), "page_viewed")).status, 400);
  assert.equal((await view(app, "no-such-stand")).status, 400);
  assert.equal((await view(app, STAND, "not-a-uuid")).status, 400);
  assert.equal((await post(app, "/api/events", { id: randomUUID(), name: "stand_viewed", standId: STAND },
    { Origin: "https://elsewhere.test" })).status, 403);
  assert.equal((await post(app, "/api/events", "{oops")).status, 400);

  const data = await report(app);
  assert.equal(data.totals.stand_viewed, 3);
  assert.equal(data.totals.stand_viewed, count(db, "SELECT COUNT(*) AS n FROM events WHERE name = 'stand_viewed'"));
  assert.deepEqual(data.mostViewed, [
    { standId: STAND, views: 2, name: "Golden Dumpling House" },
    { standId: OTHER, views: 1, name: "Fizz & Pine" },
  ]);
  // Events store only ID, name, stand and server time.
  assert.deepEqual(db.prepare("PRAGMA table_info(events)").all().map((c) => c.name), ["id", "name", "stand_id", "created_at"]);
});

test("a new rating records exactly one rating_created; retries and rejected ratings record none", async (t) => {
  const { db, app } = setup(t);
  const submissionId = randomUUID();
  assert.equal((await rate(app, STAND, 3, submissionId)).status, 201);
  assert.equal((await rate(app, STAND, 3, submissionId)).status, 200); // retry
  assert.equal((await rate(app, STAND, 5, submissionId)).status, 409); // reuse with another payload
  assert.equal((await rate(app, STAND, 9)).status, 400);
  assert.equal((await rate(app, "no-such-stand", 4)).status, 404);
  assert.equal((await rate(app, OTHER, 5)).status, 201);
  const data = await report(app);
  assert.equal(data.totals.rating_created, 2);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM ratings"), 2);
  assert.deepEqual(db.prepare("SELECT stand_id FROM events WHERE name = 'rating_created' ORDER BY stand_id").all()
    .map((r) => r.stand_id), [STAND, OTHER].sort());
});

test("if recording the event fails, the rating rolls back; tracking failures do not break browsing", async (t) => {
  t.mock.method(console, "error", () => {});
  const { db, app } = setup(t);
  db.exec("DROP TABLE events");
  const failed = await rate(app, STAND, 4);
  assert.equal(failed.status, 500);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM ratings"), 0);
  assert.equal((await view(app, STAND)).status, 500);
  const stands = await request(app, "/api/stands");
  assert.equal(stands.status, 200);
  assert.equal((await stands.json()).stands.find((s) => s.id === STAND).ratingCount, 0);
  assert.equal((await request(app, "/")).status, 200);
});

test("feedback: Yes/No with optional text, validated, stored with server time, every submission counts", async (t) => {
  const { db, app } = setup(t);
  assert.equal((await post(app, "/api/feedback", { answer: "yes", text: "  Sehr praktisch!  " })).status, 201);
  assert.equal((await post(app, "/api/feedback", { answer: "no" })).status, 201);
  assert.equal((await post(app, "/api/feedback", { answer: "yes", text: "" })).status, 201);
  assert.equal((await post(app, "/api/feedback", { answer: "yes", text: "x".repeat(500) })).status, 201);
  for (const bad of [{}, { answer: "maybe" }, { answer: "YES" }, { answer: true },
    { answer: "no", text: "x".repeat(501) }, { answer: "no", text: 42 }]) {
    assert.equal((await post(app, "/api/feedback", bad)).status, 400, JSON.stringify(bad).slice(0, 40));
  }
  assert.equal((await post(app, "/api/feedback", { answer: "yes" }, { "Sec-Fetch-Site": "cross-site" })).status, 403);
  assert.equal((await post(app, "/api/feedback", { answer: "yes" }, { "Content-Type": "text/plain" })).status, 415);
  assert.equal(count(db, "SELECT COUNT(*) AS n FROM feedback"), 4);
  assert.match(db.prepare("SELECT created_at FROM feedback LIMIT 1").get().created_at, /^\d{4}-\d\d-\d\dT/);

  const { feedback } = await report(app);
  assert.deepEqual(feedback.totals, { yes: 3, no: 1 });
  assert.deepEqual(feedback.comments.map((c) => [c.answer, c.text.slice(0, 16)]),
    [["yes", "x".repeat(16)], ["yes", "Sehr praktisch!"]]);
});

test("dashboard lists only the latest 20 non-empty comments and renders them as plain text", async (t) => {
  const { app } = setup(t, { feedbackPerMinute: 100 });
  for (let i = 1; i <= 25; i++) await post(app, "/api/feedback", { answer: "yes", text: `Kommentar ${i}` });
  await post(app, "/api/feedback", { answer: "no", text: "<img src=x onerror=alert(1)>" });
  const { feedback } = await report(app);
  assert.equal(feedback.comments.length, 20);
  assert.equal(feedback.comments[0].text, "<img src=x onerror=alert(1)>");
  assert.equal(feedback.comments[19].text, "Kommentar 7");
  assert.doesNotMatch(dashboardClient, /innerHTML|insertAdjacentHTML|outerHTML/);
});

test("feedback writes are rate limited like other public writes", async (t) => {
  let clock = 0;
  const { app } = setup(t, { now: () => clock, feedbackPerMinute: 2 });
  assert.equal((await post(app, "/api/feedback", { answer: "yes" })).status, 201);
  assert.equal((await post(app, "/api/feedback", { answer: "yes" })).status, 201);
  assert.equal((await post(app, "/api/feedback", { answer: "yes" })).status, 429);
  clock = 60_000;
  assert.equal((await post(app, "/api/feedback", { answer: "yes" })).status, 201);
});

test("without the feedback module, ratings, activity and the dashboard still work", async (t) => {
  const { db, app } = setup(t, {}, { withFeedback: false });
  assert.doesNotMatch(await (await request(app, "/")).text(), /fb-toggle/);
  assert.equal((await post(app, "/api/feedback", { answer: "yes" })).status, 404);
  assert.equal((await rate(app, STAND, 5)).status, 201);
  assert.equal((await view(app, STAND)).status, 201);
  const data = await report(app);
  assert.deepEqual(data.totals, { stand_viewed: 1, rating_created: 1 });
  assert.equal("feedback" in data, false);
  assert.equal(tables(db).includes("feedback"), false);
});

test("upgrading a core database keeps ratings without backfilling; feedback and events survive restarts", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "learning-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filename = join(dir, "counter.sqlite");

  let db = new DatabaseSync(filename);
  try {
    const core = makeSite(db);
    await rate(core, STAND, 3);
    await rate(core, STAND, 5);
  } finally { db.close(); }

  db = new DatabaseSync(filename);
  try {
    const app = makeLearningSite(db);
    const stand = (await (await request(app, "/api/stands")).json()).stands.find((s) => s.id === STAND);
    assert.equal(stand.ratingCount, 2);
    assert.equal(stand.average, 4);
    assert.deepEqual((await report(app)).totals, { stand_viewed: 0, rating_created: 0 });
    await view(app, STAND);
    await rate(app, OTHER, 4);
    await post(app, "/api/feedback", { answer: "yes", text: "Hilfreich" });
  } finally { db.close(); }

  db = new DatabaseSync(filename);
  try {
    const data = await report(makeLearningSite(db));
    assert.deepEqual(data.totals, { stand_viewed: 1, rating_created: 1 });
    assert.deepEqual(data.feedback.totals, { yes: 1, no: 0 });
    assert.equal(data.feedback.comments[0].text, "Hilfreich");
    assert.equal(count(db, "SELECT COUNT(*) AS n FROM ratings"), 3);
  } finally { db.close(); }
});

test("module scripts run in their own scope so they cannot clash with the product's globals", () => {
  for (const source of [feedbackClient, eventsClient]) {
    assert.match(source, /^\(\(\) => \{\n/);
    assert.match(source, /\n\}\)\(\);$/);
    new Function(source); // parses as a script
  }
});
