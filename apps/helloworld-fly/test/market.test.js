import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { randomUUID } from "node:crypto";
import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { makeApp, makeSite } from "./adapter.js";
import { seedStands } from "../src/market.js";

const STAND = "golden-dumpling";
const request = (app, path, options) => app(new Request(`https://market.test${path}`, options));
const rate = (app, standId, body, headers = {}) => request(app, `/api/stands/${standId}/ratings`, {
  method: "POST",
  headers: { "Content-Type": "application/json", ...headers },
  body: typeof body === "string" ? body : JSON.stringify(body),
});
const stands = async (app) => (await (await request(app, "/api/stands")).json()).stands;
const standOf = async (app, id) => (await stands(app)).find((s) => s.id === id);
const ratingRows = (db) => db.prepare("SELECT COUNT(*) AS n FROM ratings").get().n;
function setup(t, options) {
  const db = new DatabaseSync(":memory:");
  t.after(() => db.close());
  return { db, app: makeSite(db, options) };
}

test("seeds fictional stands with category and location, all unrated", async (t) => {
  const { app } = setup(t);
  const list = await stands(app);
  assert.equal(list.length, seedStands.length);
  for (const stand of list) {
    assert.ok(stand.name && stand.description && stand.location);
    assert.ok(["food", "drinks", "both"].includes(stand.category));
    assert.equal(stand.ratingCount, 0);
    assert.equal(stand.average, null);
  }
  const page = await request(app, "/");
  assert.match(await page.text(), /No ratings yet|MarketBites/);
  for (const [path, type] of [["/market.js", "javascript"], ["/market.css", "css"]]) {
    assert.match((await request(app, path)).headers.get("content-type"), new RegExp(type));
  }
  assert.ok((await (await request(app, "/market.js")).text()).includes("No ratings yet"));
});

test("ratings of 3 and 5 give a count of 2 and an average of 4, stored in SQLite", async (t) => {
  const { db, app } = setup(t);
  const first = await rate(app, STAND, { score: 3, submissionId: randomUUID() });
  assert.equal(first.status, 201);
  const second = await rate(app, STAND, { score: 5, submissionId: randomUUID() });
  const body = await second.json();
  assert.equal(body.stand.ratingCount, 2);
  assert.equal(body.stand.average, 4);
  assert.deepEqual(await standOf(app, STAND), body.stand);
  const stored = db.prepare("SELECT score FROM ratings WHERE stand_id = ? ORDER BY id").all(STAND);
  assert.deepEqual(stored.map((r) => r.score), [3, 5]);
  assert.equal((await standOf(app, "fizz-and-pine")).ratingCount, 0);
});

test("rejects invalid scores, bad submission IDs and unknown stands without storing", async (t) => {
  const { db, app } = setup(t);
  for (const score of [0, 6, -1, 4.5, "5", null, true, undefined]) {
    assert.equal((await rate(app, STAND, { score, submissionId: randomUUID() })).status, 400, `score ${score}`);
  }
  for (const submissionId of [undefined, "", "abc", 42, "' OR 1=1 --".padEnd(36, "x")]) {
    assert.equal((await rate(app, STAND, { score: 4, submissionId })).status, 400);
  }
  for (const standId of ["no-such-stand", "UPPER", "a%20b", "x".repeat(65)]) {
    assert.equal((await rate(app, standId, { score: 4, submissionId: randomUUID() })).status, 404);
  }
  assert.equal((await rate(app, STAND, "{not json")).status, 400);
  assert.equal((await rate(app, STAND, "[1,2]")).status, 400);
  assert.equal((await rate(app, STAND, { score: 4, submissionId: randomUUID(), pad: "x".repeat(2000) })).status, 413);
  assert.equal((await rate(app, STAND, { score: 4, submissionId: randomUUID() }, { "Content-Type": "text/plain" })).status, 415);
  assert.equal(ratingRows(db), 0);
});

test("database constraints reject bad rows even without the API", (t) => {
  const { db } = setup(t);
  const insert = db.prepare("INSERT INTO ratings (submission_id, stand_id, score) VALUES (?, ?, ?)");
  assert.throws(() => insert.run(randomUUID(), STAND, 6));
  assert.throws(() => insert.run(randomUUID(), STAND, 4.5));
  assert.throws(() => insert.run(randomUUID(), "missing-stand", 3));
  assert.equal(ratingRows(db), 0);
});

test("a retried submission is stored once; reusing its ID with another payload is rejected", async (t) => {
  const { db, app } = setup(t);
  const submissionId = randomUUID();
  const responses = await Promise.all([1, 2, 3].map(() => rate(app, STAND, { score: 4, submissionId })));
  assert.deepEqual(responses.map((r) => r.status).sort(), [200, 200, 201]);
  const replay = await rate(app, STAND, { score: 4, submissionId });
  assert.equal((await replay.json()).replayed, true);
  assert.equal((await standOf(app, STAND)).ratingCount, 1);
  assert.equal((await rate(app, STAND, { score: 2, submissionId })).status, 409);
  assert.equal((await rate(app, "fizz-and-pine", { score: 4, submissionId })).status, 409);
  assert.equal(ratingRows(db), 1);
  // A new deliberate submission with the same score is a new rating.
  assert.equal((await rate(app, STAND, { score: 4, submissionId: randomUUID() })).status, 201);
  assert.equal((await standOf(app, STAND)).ratingCount, 2);
});

test("blocks cross-origin writes, wrong methods and bounds write traffic", async (t) => {
  let clock = 0;
  const { app } = setup(t, { now: () => clock, writesPerMinute: 1 });
  const ok = { score: 5, submissionId: randomUUID() };
  assert.equal((await rate(app, STAND, ok, { Origin: "https://elsewhere.test" })).status, 403);
  assert.equal((await rate(app, STAND, ok, { "Sec-Fetch-Site": "cross-site" })).status, 403);
  const wrong = await request(app, `/api/stands/${STAND}/ratings`);
  assert.equal(wrong.status, 405);
  assert.equal(wrong.headers.get("allow"), "POST");
  assert.equal((await request(app, "/api/stands", { method: "POST" })).status, 405);
  assert.equal((await rate(app, STAND, ok, { Origin: "https://market.test" })).status, 201);
  const limited = await rate(app, STAND, { score: 5, submissionId: randomUUID() });
  assert.equal(limited.status, 429);
  clock = 60_000;
  assert.equal((await rate(app, STAND, { score: 5, submissionId: randomUUID() })).status, 201);
});

test("restart keeps ratings and the counter; re-seeding is idempotent and never overwrites", async (t) => {
  const dir = mkdtempSync(join(tmpdir(), "marketbites-"));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const filename = join(dir, "counter.sqlite");

  // A database from Stage 1 that only knows the counter.
  let db = new DatabaseSync(filename);
  try {
    const counterOnly = makeApp(db);
    for (let i = 0; i < 3; i++) await counterOnly(new Request("https://market.test/api/counter/increment", { method: "POST" }));
  } finally { db.close(); }

  db = new DatabaseSync(filename);
  try {
    const app = makeSite(db);
    assert.deepEqual(await (await request(app, "/api/counter")).json(), { value: 3 });
    await rate(app, STAND, { score: 3, submissionId: randomUUID() });
    await rate(app, STAND, { score: 5, submissionId: randomUUID() });
    db.prepare("UPDATE stands SET name = 'Renamed by operator' WHERE id = ?").run(STAND);
  } finally { db.close(); }

  db = new DatabaseSync(filename);
  try {
    const app = makeSite(db);
    const stand = await standOf(app, STAND);
    assert.equal(stand.name, "Renamed by operator");
    assert.equal(stand.ratingCount, 2);
    assert.equal(stand.average, 4);
    assert.equal((await stands(app)).length, seedStands.length);
    assert.deepEqual(await (await request(app, "/api/counter")).json(), { value: 3 });
  } finally { db.close(); }
});

test("routes MarketBites at / and keeps the counter and health check working", async (t) => {
  const { app } = setup(t);
  assert.match(await (await request(app, "/")).text(), /<title>MarketBites/);
  assert.match(await (await request(app, "/counter")).text(), /SQLite counter/);
  assert.equal((await request(app, "/api/counter")).status, 200);
  assert.equal((await request(app, "/missing")).status, 404);
  assert.equal((await request(app, "/api/stands/x")).status, 404);
});

test("does not leak internal errors", async (t) => {
  t.mock.method(console, "error", () => {});
  const { createMarketApp } = await import("../src/market-app.js");
  const app = createMarketApp({ listStands() { throw new Error("secret path"); } });
  const response = await request(app, "/api/stands");
  assert.equal(response.status, 500);
  assert.doesNotMatch(await response.text(), /secret/);
});

test("serves one SVG illustration per seeded stand plus a fallback, nothing else", async (t) => {
  const { app } = setup(t);
  for (const id of [...seedStands.map((s) => s.id), "default"]) {
    const response = await request(app, `/art/${id}.svg`);
    assert.equal(response.status, 200, id);
    assert.equal(response.headers.get("content-type"), "image/svg+xml");
    assert.match(await response.text(), /^<svg xmlns="http:\/\/www.w3.org\/2000\/svg"/);
  }
  for (const path of ["/art/unknown.svg", "/art/%2e%2e%2fmarket.js", "/art/constructor.svg", "/art/__proto__.svg"]) {
    assert.equal((await request(app, path)).status, 404, path);
  }
  assert.equal((await request(app, "/art/default.svg", { method: "POST" })).status, 405);
  assert.match((await request(app, "/")).headers.get("content-security-policy"), /img-src 'self'/);
});

test("serves the compressed header photo with alt text, German title and day-long caching", async (t) => {
  const { app } = setup(t);
  for (const path of ["/images/weihnachtsmarkt.webp", "/images/weihnachtsmarkt-800.webp"]) {
    const response = await request(app, path);
    assert.equal(response.status, 200, path);
    assert.equal(response.headers.get("content-type"), "image/webp");
    assert.equal(response.headers.get("cache-control"), "public, max-age=86400");
    const bytes = new Uint8Array(await response.arrayBuffer());
    assert.equal(new TextDecoder().decode(bytes.slice(8, 12)), "WEBP");
    assert.ok(bytes.length < 300 * 1024, `${path} is ${bytes.length} bytes`);
  }
  assert.equal((await request(app, "/images/weihnachtsmarkt.jpeg")).status, 404);
  const html = await (await request(app, "/")).text();
  assert.match(html, /<h1>Weihnachtsmarkt<\/h1>/);
  assert.match(html, /<img src="\/images\/weihnachtsmarkt\.webp"[^>]*alt="Verschneiter Weihnachtsmarkt[^"]+"/);
});
