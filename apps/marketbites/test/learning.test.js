import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { AppletState } from "../src/learning.js";
import { fail } from "../src/app.js";
import { createFeedback } from "../src/modules/feedback.js";
import { createLearning, learningReport } from "../src/modules/learning.js";
import { stands } from "../generated/stands.js";

function setup() {
  const db = new DatabaseSync(":memory:");
  const sql = { exec: (query, ...params) => db.prepare(query).all(...params) };
  const ctx = { storage: { sql, transactionSync(callback) {
    db.exec("SAVEPOINT rating");
    try {
      const result = callback();
      db.exec("RELEASE rating");
      return result;
    } catch (error) {
      db.exec("ROLLBACK TO rating; RELEASE rating");
      throw error;
    }
  } } };
  const state = new AppletState(ctx);
  const request = (path, body, headers = {}) => state.fetch(new Request(`https://example.test${path}`, {
    ...(body === undefined ? {} : { method: "POST", body: JSON.stringify(body) }),
    headers: { "Content-Type": "application/json", ...headers },
  }));
  return { db, sql, ctx, state, request };
}
const view = { id: "view-1", name: "stand_viewed", standId: stands[0].id };
const vote = { standId: stands[0].id, wine: 4, atmosphere: 5 };

test("views are validated, deduplicated and reported without private properties", async () => {
  const app = setup();
  try {
    assert.equal((await app.request("/api/events", { ...view, text: "not stored", account: "secret" })).status, 200);
    assert.equal((await app.request("/api/events", view)).status, 200);
    for (const invalid of [{ ...view, name: "rating_created" }, { ...view, standId: "unknown" }, { ...view, id: null }])
      assert.equal((await app.request("/api/events", invalid)).status, 400);
    assert.equal((await app.request("/api/events", { ...view, standId: stands[1].id })).status, 409);
    const report = await (await app.request("/api/learning")).json();
    assert.deepEqual(report.totals, { stand_viewed: 1, rating_created: 0 });
    assert.equal(report.mostViewed[0].name, stands[0].name);
    assert.deepEqual(Object.keys(app.db.prepare("SELECT * FROM events").get()).sort(), ["created_at", "id", "name", "stand"]);
  } finally { app.db.close(); }
});

test("feedback validates, reports latest 20 text responses and survives state restart", async () => {
  const app = setup();
  try {
    for (const body of [{ answer: "maybe" }, { answer: "yes", text: 1 }, { answer: "no", text: "x".repeat(501) }])
      assert.equal((await app.request("/api/feedback", body)).status, 400);
    for (let i = 0; i < 21; i++) app.state.feedback.submit({ answer: "yes", text: `Comment ${i}` });
    assert.equal((await app.request("/api/feedback", { answer: "no" })).status, 201);
    const restarted = new AppletState(app.ctx);
    const report = await (await restarted.fetch(new Request("https://example.test/api/learning"))).json();
    assert.deepEqual(report.feedback.totals, { yes: 21, no: 1 });
    assert.equal(report.feedback.responses.length, 20);
    assert.equal(report.feedback.responses[0].text, "Comment 20");
    assert.equal(report.feedback.responses.at(-1).text, "Comment 1");
  } finally { app.db.close(); }
});

test("only new successful ratings record creation; event failure rolls back the rating", async () => {
  const app = setup();
  try {
    app.db.exec("CREATE TRIGGER reject_event BEFORE INSERT ON events BEGIN SELECT RAISE(ABORT, 'event unavailable'); END");
    assert.equal((await app.request("/api/votes", vote)).status, 500);
    assert.equal(app.db.prepare("SELECT COUNT(*) AS n FROM votes").get().n, 0);
    app.db.exec("DROP TRIGGER reject_event");
    const created = await app.request("/api/votes", vote);
    assert.equal(created.status, 200);
    const Cookie = created.headers.get("set-cookie").split(";")[0];
    assert.equal((await app.request("/api/votes", vote, { Cookie })).status, 200);
    assert.equal((await app.request("/api/votes", { ...vote, wine: 2 }, { Cookie })).status, 200);
    assert.equal((await app.request("/api/votes", { ...vote, wine: 0 }, { Cookie })).status, 400);
    assert.equal(app.state.learning.report().totals.rating_created, 1);
    assert.equal(app.db.prepare("SELECT wine FROM votes").get().wine, 2);
  } finally { app.db.close(); }
});

test("first-vote retries without a received cookie do not duplicate ratings or creation events", async () => {
  const app = setup();
  try {
    const body = { ...vote, requestId: crypto.randomUUID() };
    const first = await app.request("/api/votes", body);
    const retry = await app.request("/api/votes", body);
    assert.equal(first.status, 200);
    assert.equal(retry.status, 200);
    assert.equal(first.headers.get("set-cookie"), retry.headers.get("set-cookie"));
    assert.equal(app.db.prepare("SELECT COUNT(*) AS n FROM votes").get().n, 1);
    assert.equal(app.state.learning.report().totals.rating_created, 1);
    assert.equal((await app.request("/api/votes", { ...vote, requestId: 123 })).status, 400);
  } finally { app.db.close(); }
});

test("module public writes reuse origin, size, content type and rate protections", async () => {
  const app = setup();
  try {
    for (const path of ["/api/feedback", "/api/events"]) {
      const body = path.endsWith("feedback") ? { answer: "yes" } : view;
      assert.equal((await app.request(path, body, { Origin: "https://evil.test" })).status, 403);
      assert.equal((await app.request(path, body, { "Sec-Fetch-Site": "cross-site" })).status, 403);
      assert.equal((await app.request(path, body, { "Content-Type": "text/plain" })).status, 415);
      assert.equal((await app.request(path, { ...body, padding: "x".repeat(3000) })).status, 413);
    }
    for (let i = 0; i < 20; i++)
      assert.equal((await app.request("/api/feedback", { answer: "yes" })).status, 201);
    const limited = await app.request("/api/feedback", { answer: "yes" });
    assert.equal(limited.status, 429);
    assert.equal(limited.headers.get("retry-after"), "600");
    for (let i = 0; i < 120; i++)
      assert.equal((await app.request("/api/events", { ...view, id: `view-${i}` })).status, 200);
    assert.equal((await app.request("/api/events", { ...view, id: "over-limit" })).status, 429);
  } finally { app.db.close(); }
});

test("existing demo labels are migrated in storage without changing counts or timestamps", () => {
  const app = setup();
  try {
    app.state.feedback.submit({ answer: "yes", text: "[DEMO — erfunden] Ein Beispiel." });
    app.state.feedback.submit({ answer: "no", text: "Unveränderter Kommentar." });
    const before = app.db.prepare("SELECT * FROM feedback ORDER BY id").all();
    new AppletState(app.ctx);
    new AppletState(app.ctx); // Repeated initialization must be harmless.
    const after = app.db.prepare("SELECT * FROM feedback ORDER BY id").all();
    assert.deepEqual(after.map((row) => ({ ...row })), before.map((row) => ({
      ...row, text: row.text.replace(/^\[DEMO — erfunden\]/, "[demo]"),
    })));
  } finally { app.db.close(); }
});

test("feedback works independently and learning reporting can omit feedback", () => {
  const db = new DatabaseSync(":memory:");
  try {
    const sql = { exec: (query, ...params) => db.prepare(query).all(...params) };
    const feedback = createFeedback({ sql, fail });
    feedback.submit({ answer: "yes", text: "Useful" });
    assert.equal(feedback.report().totals.yes, 1);
    assert.equal(db.prepare("SELECT name FROM sqlite_master WHERE name='events'").get(), undefined);
    const learning = createLearning({ sql, fail, isStand: (id) => id === stands[0].id });
    learning.recordView(view);
    const report = learningReport({ learning, standName: () => "Demo" });
    assert.equal(report.feedback, undefined);
    assert.equal(report.totals.stand_viewed, 1);
  } finally { db.close(); }
});
