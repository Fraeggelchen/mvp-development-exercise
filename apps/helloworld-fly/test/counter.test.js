import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeApp } from "./adapter.js";
import { createApp } from "../src/app.js";

const request = (app, path = "/api/counter", options) =>
  app(new Request(`https://counter.test${path}`, options));
const bump = (app, options = {}) => request(app, "/api/counter/increment", { method: "POST", ...options });
function setup(t, options) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  return { db, app: makeApp(db, options) };
}

test("starts at zero and serves an accessible counter UI and external assets", async (t) => {
  const { app } = setup(t);
  const response = await request(app);
  assert.deepEqual(await response.json(), { value: 0 });
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.equal(response.headers.get("set-cookie"), null);
  const page = await request(app, "/counter");
  assert.match(await page.text(), /aria-live="polite"/);
  for (const [path, type] of [["/client.js", "javascript"], ["/style.css", "css"]]) {
    const asset = await request(app, path);
    assert.equal(asset.status, 200);
    assert.match(asset.headers.get("content-type"), new RegExp(type));
  }
  assert.equal(await (await request(app, "/counter", { method: "HEAD" })).text(), "");
});

test("increments atomically, is shared by browsers and is really stored in SQLite", async (t) => {
  const { db, app } = setup(t);
  const responses = await Promise.all(Array.from({ length: 20 }, () => bump(app)));
  const values = await Promise.all(responses.map(async (response) => {
    assert.equal(response.status, 200);
    return (await response.json()).value;
  }));
  assert.deepEqual(values.sort((a, b) => a - b), Array.from({ length: 20 }, (_, i) => i + 1));
  assert.deepEqual(await (await request(app, "/api/counter", { headers: { Cookie: "different=browser" } })).json(), { value: 20 });
  assert.equal(db.prepare("SELECT value FROM counter WHERE id = 1").get().value, 20);
});

test("schema initialization and a fresh instance preserve an existing database", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "hello-counter-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filename = join(dir, "counter.sqlite");
  let db = new DatabaseSync(filename);
  try {
    const app = makeApp(db);
    await bump(app);
    await bump(app);
  } finally { db.close(); }
  db = new DatabaseSync(filename);
  try {
    const restarted = makeApp(db);
    assert.deepEqual(await (await request(restarted)).json(), { value: 2 });
    assert.deepEqual(await (await bump(restarted)).json(), { value: 3 });
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM counter").get().count, 1);
  } finally { db.close(); }
});

test("rejects unknown routes, wrong methods and cross-origin writes without changing state", async (t) => {
  const { app } = setup(t);
  for (const path of ["/missing", "/constructor", "/toString", "/__proto__"]) {
    assert.equal((await request(app, path)).status, 404);
  }
  const wrong = await request(app, "/api/counter/increment");
  assert.equal(wrong.status, 405);
  assert.equal(wrong.headers.get("allow"), "POST");
  assert.equal((await request(app, "/api/counter", { method: "POST" })).status, 405);
  assert.equal((await bump(app, { headers: { Origin: "https://elsewhere.test" } })).status, 403);
  assert.equal((await bump(app, { headers: { "Sec-Fetch-Site": "cross-site" } })).status, 403);
  assert.deepEqual(await (await request(app)).json(), { value: 0 });
  assert.equal((await bump(app, { headers: { Origin: "https://counter.test" } })).status, 200);
});

test("bounds write traffic and allows requests again in the next window", async (t) => {
  let clock = 0;
  const { app } = setup(t, { now: () => clock, writesPerMinute: 2 });
  assert.equal((await bump(app)).status, 200);
  assert.equal((await bump(app)).status, 200);
  const limited = await bump(app);
  assert.equal(limited.status, 429);
  assert.equal(limited.headers.get("retry-after"), "60");
  assert.deepEqual(await (await request(app)).json(), { value: 2 });
  clock = 60_000;
  assert.equal((await bump(app)).status, 200);
});

test("does not leak internal errors to the browser", async (t) => {
  const errors = t.mock.method(console, "error", () => {});
  const app = createApp({ read() { throw new Error("secret database location"); } });
  const response = await request(app);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: "Counter unavailable. Please try again." });
  assert.equal(errors.mock.callCount(), 1);
});
