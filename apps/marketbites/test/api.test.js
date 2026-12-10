import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import worker, { AppletState } from "../src/index.js";
import { stands } from "../generated/stands.js";
import { media } from "../generated/media.js";

function setup() {
  const db = new DatabaseSync(":memory:");
  const ctx = {
    storage: {
      transactionSync(callback) {
        db.exec("SAVEPOINT rating");
        try {
          const result = callback();
          db.exec("RELEASE rating");
          return result;
        } catch (error) {
          db.exec("ROLLBACK TO rating; RELEASE rating");
          throw error;
        }
      },
      sql: {
        exec(query, ...params) {
          return db.prepare(query).all(...params);
        },
      },
    },
  };
  const state = new AppletState(ctx);
  const env = {
    APPLET_STATE: {
      idFromName(name) {
        assert.equal(name, "default");
        return name;
      },
      get() {
        return state;
      },
    },
  };
  const request = (path, opts) =>
    state.fetch(new Request("https://example.test" + path, opts));
  return { db, ctx, state, env, request };
}
async function visitor(app) {
  // Model distinct browsers that already hold a valid random visitor cookie.
  const cookie = `bg_visitor=${crypto.randomUUID().replaceAll("-", "")}${crypto.randomUUID().replaceAll("-", "")}`;
  const response = await app.request("/api/bootstrap", {
    headers: { Cookie: cookie },
  });
  return { cookie, data: await response.json() };
}
function send(app, cookie, body, extra = {}) {
  return app.request("/api/votes", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Cookie: cookie,
      Origin: "https://example.test",
      "CF-Connecting-IP": "192.0.2.1",
      ...extra,
    },
    body: JSON.stringify(body),
  });
}
const vote = { standId: stands[0].id, wine: 4, atmosphere: 5 };

test("bootstrap returns all 17 stands without gallery payloads or invented scores", async () => {
  const app = setup(),
    { cookie, data } = await visitor(app);
  assert.equal(data.stands.length, 17);
  assert.deepEqual(data.votes, {});
  assert.equal(data.stands.filter((s) => s.coordinates).length, 17);
  assert.equal(data.stands.filter((s) => !s.coordinates).length, 0);
  assert.deepEqual(data.stands.find((s) => s.id === "schwarzwaldgrill").coordinates,
    { latitude: 50.73424, longitude: 7.09884, approximate: true });
  assert.deepEqual(data.stands.find((s) => s.id === "verpoorten").coordinates,
    { latitude: 50.73542, longitude: 7.09840, approximate: true });
  assert.deepEqual(data.stands[0].coordinates, { latitude: 50.73403, longitude: 7.09937, approximate: false });
  assert.match(cookie, /^bg_visitor=[a-f0-9]{64}$/);
  assert.equal(data.stands[0].images, undefined);
  assert.deepEqual(data.stands[0].stats, {
    count: 0,
    wine: null,
    atmosphere: null,
    price: null,
    priceCount: 0,
  });
  const response = await app.request("/api/bootstrap");
  assert.equal(response.headers.get("set-cookie"), null);
  assert.equal(response.headers.get("cache-control"), "no-store");
  assert.match(response.headers.get("permissions-policy"), /geolocation=\(self\)/);
  assert.match(response.headers.get("content-security-policy"), /img-src 'self' data: https:\/\/tile\.openstreetmap\.org;/);
});
test("voting cookie is created only after a successful first vote", async () => {
  const app = setup();
  assert.equal(
    (await app.request("/api/bootstrap")).headers.get("set-cookie"),
    null,
  );
  const invalid = await send(app, "", { ...vote, wine: 0 });
  assert.equal(invalid.status, 400);
  assert.equal(invalid.headers.get("set-cookie"), null);
  const result = await send(app, "", vote);
  assert.equal(result.status, 200);
  const header = result.headers.get("set-cookie");
  assert.match(
    header,
    /^bg_visitor=[a-f0-9]{64}; HttpOnly; SameSite=Lax; Path=\/; Max-Age=31536000; Secure$/,
  );
  const cookie = header.split(";")[0];
  const bootstrap = await (
    await app.request("/api/bootstrap", { headers: { Cookie: cookie } })
  ).json();
  assert.deepEqual(bootstrap.votes[vote.standId], {
    wine: 4,
    atmosphere: 5,
    price: null,
  });
});
test("ratings expire after 365 days; alarm removes expired data", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  await send(app, cookie, vote);
  app.db
    .prepare("UPDATE votes SET updated_at = ?")
    .run(Date.now() - 366 * 86400000);
  await app.state.alarm();
  assert.equal(app.state.stats(vote.standId).count, 0);
  assert.deepEqual(app.state.own("unused"), {});
  await send(app, cookie, vote);
  app.db
    .prepare("UPDATE votes SET updated_at = ?")
    .run(Date.now() - 366 * 86400000);
  const bootstrap = await (
    await app.request("/api/bootstrap", { headers: { Cookie: cookie } })
  ).json();
  assert.deepEqual(bootstrap.votes, {});
  assert.equal(bootstrap.stands[0].stats.count, 0);
});
test("vote can be edited without increasing count; visitors have private own-vote state", async () => {
  const app = setup(),
    a = await visitor(app),
    b = await visitor(app);
  assert.equal((await send(app, a.cookie, vote)).status, 200);
  const edited = await send(app, a.cookie, { ...vote, wine: 2 });
  assert.deepEqual((await edited.json()).stats, {
    count: 1,
    wine: 2,
    atmosphere: 5,
    price: null,
    priceCount: 0,
  });
  await send(app, b.cookie, vote);
  const own = await (
    await app.request("/api/bootstrap", { headers: { Cookie: a.cookie } })
  ).json();
  assert.deepEqual(own.votes[vote.standId], {
    wine: 2,
    atmosphere: 5,
    price: null,
  });
  assert.deepEqual(own.stands[0].stats, {
    count: 2,
    wine: 3,
    atmosphere: 5,
    price: null,
    priceCount: 0,
  });
  const untouched = await visitor(app);
  assert.deepEqual(untouched.data.votes, {});
});
test("optional price is validated, editable, removable and reported as median", async () => {
  const app = setup(),
    a = await visitor(app),
    b = await visitor(app),
    c = await visitor(app);
  for (const price of [99, 1501, 4.5, "450", -450, true])
    assert.equal(
      (await send(app, a.cookie, { ...vote, price })).status,
      400,
      `price ${price}`,
    );
  assert.equal(app.state.stats(vote.standId).count, 0);
  const first = await (await send(app, a.cookie, { ...vote, price: 450 })).json();
  assert.deepEqual(first.vote, { wine: 4, atmosphere: 5, price: 450 });
  assert.equal(first.stats.price, 450);
  assert.equal(first.stats.priceCount, 1);
  // A vote without a price counts for the stars but not for the price.
  await send(app, b.cookie, { ...vote, price: null });
  await send(app, c.cookie, { ...vote, price: 1200 });
  let stats = app.state.stats(vote.standId);
  assert.equal(stats.count, 3);
  assert.equal(stats.priceCount, 2);
  assert.equal(stats.price, 450);
  await send(app, b.cookie, { ...vote, price: 500 });
  assert.equal(app.state.stats(vote.standId).price, 500);
  // Requests without the field (older cached clients) keep the saved price.
  const kept = await (await send(app, a.cookie, { ...vote, wine: 1 })).json();
  assert.deepEqual(kept.vote, { wine: 1, atmosphere: 5, price: 450 });
  const own = await (
    await app.request("/api/bootstrap", { headers: { Cookie: a.cookie } })
  ).json();
  assert.equal(own.votes[vote.standId].price, 450);
  // An explicit null removes it again.
  const cleared = await (await send(app, a.cookie, { ...vote, price: null })).json();
  assert.equal(cleared.vote.price, null);
  assert.equal(cleared.stats.priceCount, 2);
  assert.equal(cleared.stats.count, 3);
});
test("existing databases without the price column are migrated in place", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  app.db.exec("ALTER TABLE votes DROP COLUMN price_cents");
  app.db
    .prepare(
      "INSERT INTO votes(visitor,stand,wine,atmosphere,updated_at) VALUES ('old',?,3,3,?)",
    )
    .run(vote.standId, Date.now());
  const restarted = new AppletState(app.ctx);
  new AppletState(app.ctx); // Re-running the migration is harmless.
  assert.deepEqual(restarted.stats(vote.standId), {
    count: 1,
    wine: 3,
    atmosphere: 3,
    price: null,
    priceCount: 0,
  });
  app.state = restarted;
  assert.equal((await send(app, cookie, { ...vote, price: 400 })).status, 200);
  assert.equal(restarted.stats(vote.standId).price, 400);
});
test("SQLite survives a Durable Object instance restart", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  await send(app, cookie, vote);
  const restarted = new AppletState(app.ctx);
  const result = await restarted.fetch(
    new Request("https://example.test/api/bootstrap", {
      headers: { Cookie: cookie },
    }),
  );
  assert.equal((await result.json()).stands[0].stats.count, 1);
});
test("ratings reject missing, out-of-range, fractional and string scores", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  for (const n of [undefined, 0, 6, 1.5, "5", null]) {
    assert.equal((await send(app, cookie, { ...vote, wine: n })).status, 400);
    assert.equal(
      (await send(app, cookie, { ...vote, atmosphere: n })).status,
      400,
    );
  }
  assert.equal(
    (await send(app, cookie, { ...vote, standId: "missing" })).status,
    400,
  );
  assert.equal(app.state.stats(vote.standId).count, 0);
});
test("mutation requires same-origin and correct method/content type", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  assert.equal(
    (await send(app, cookie, vote, { Origin: "https://evil.test" })).status,
    403,
  );
  assert.equal(
    (await send(app, cookie, vote, { "Sec-Fetch-Site": "cross-site" })).status,
    403,
  );
  assert.equal(
    (await send(app, cookie, vote, { "Content-Type": "text/plain" })).status,
    415,
  );
  assert.equal((await app.request("/api/votes")).status, 405);
});
test("payload limit is enforced on actual bytes, not content-length alone", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  assert.equal(
    (await send(app, cookie, { ...vote, extra: "x".repeat(3000) })).status,
    413,
  );
  const malformed = await app.request("/api/votes", {
    method: "POST",
    headers: { Cookie: cookie, "Content-Type": "application/json" },
    body: "{oops",
  });
  assert.equal(malformed.status, 400);
});
test("browser rate limit responds with Retry-After; expired limits recover", async () => {
  const app = setup(),
    { cookie } = await visitor(app);
  for (let i = 0; i < 8; i++)
    assert.equal((await send(app, cookie, vote)).status, 200);
  const blocked = await send(app, cookie, vote);
  assert.equal(blocked.status, 429);
  assert.equal(blocked.headers.get("retry-after"), "600");
  app.db.prepare("UPDATE limits SET expires = 0").run();
  assert.equal((await send(app, cookie, vote)).status, 200);
});
test("network rate limit survives new browser identities and never persists raw IP", async () => {
  const app = setup();
  for (let i = 0; i < 30; i++) {
    const { cookie } = await visitor(app);
    assert.equal((await send(app, cookie, vote)).status, 200);
  }
  const { cookie } = await visitor(app);
  assert.equal((await send(app, cookie, vote)).status, 429);
  const rows = app.db.prepare("SELECT * FROM limits").all();
  assert.ok(!JSON.stringify(rows).includes("192.0.2.1"));
  assert.equal(app.state.stats(vote.standId).count, 30);
});
test("detail endpoint has every gallery image but no imported contact info or raw HTML", async () => {
  const app = setup();
  const response = await app.request("/api/stands/" + vote.standId);
  const detail = await response.json();
  assert.ok(detail.images.length >= 7);
  assert.ok(detail.images.every((i) => i.url.startsWith("/media/")));
  assert.equal(detail.rawEntryHtml, undefined);
  assert.equal(detail.emails, undefined);
  assert.equal((await app.request("/api/stands/unknown")).status, 404);
});
test("static image requests bypass database and support immutable caching / HEAD / 304", async () => {
  const path = stands[0].thumbnail;
  const response = await worker.fetch(
    new Request("https://example.test" + path),
    {},
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("content-type"), "image/webp");
  assert.match(response.headers.get("cache-control"), /immutable/);
  const bytes = new Uint8Array(await response.arrayBuffer());
  assert.equal(new TextDecoder().decode(bytes.slice(0, 4)), "RIFF");
  const cached = await worker.fetch(
    new Request("https://example.test" + path, {
      headers: { "If-None-Match": response.headers.get("etag") },
    }),
    {},
  );
  assert.equal(cached.status, 304);
  const head = await worker.fetch(
    new Request("https://example.test" + path, { method: "HEAD" }),
    {},
  );
  assert.equal(await head.text(), "");
});
test("privacy notice is public without JavaScript, cookies or database access", async () => {
  for (const path of ["/datenschutz", "/datenschutz/"]) {
    const response = await worker.fetch(
      new Request("https://example.test" + path),
      {},
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("set-cookie"), null);
    const html = await response.text();
    assert.match(html, /Tavon GmbH/);
    assert.match(html, /Cloudflare/);
    assert.match(html, /Art\. 21 DSGVO/);
    assert.doesNotMatch(html, /<script[\s>]/i);
  }
});
test("HTML and local font load with security headers; unknown routes are 404", async () => {
  const response = await worker.fetch(new Request("https://example.test/"), {});
  assert.equal(response.status, 200);
  assert.match(await response.text(), /lang="de"/);
  assert.match(
    response.headers.get("content-security-policy"),
    /frame-ancestors 'none'/,
  );
  const font = await worker.fetch(
    new Request(
      "https://example.test" +
        Object.keys(media).find((path) => path.endsWith(".woff2")),
    ),
    {},
  );
  assert.equal(font.headers.get("content-type"), "font/woff2");
  const app = setup();
  assert.equal(
    (await worker.fetch(new Request("https://example.test/health"), app.env))
      .status,
    200,
  );
  assert.equal(
    (await worker.fetch(new Request("https://example.test/missing"), app.env))
      .status,
    404,
  );
});
