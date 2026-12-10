import { assets } from "../generated/assets.js";
import { media } from "../generated/media.js";
import { stands } from "../generated/stands.js";

const byId = new Map(stands.map((s) => [s.id, s]));
const VOTE_RETENTION_MS = 365 * 24 * 60 * 60 * 1000;
// Optional price per portion or drink per vote, in euro cents (without deposit).
// Keep the legacy `wine` score field and bg_visitor cookie for existing data/session compatibility.
const PRICE_MIN_CENTS = 100;
const PRICE_MAX_CENTS = 1500;
const baseHeaders = {
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(self), camera=(), microphone=()",
  "Content-Security-Policy":
    "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self' data: https://tile.openstreetmap.org; connect-src 'self'; font-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'self'",
};
export const json = (body, status = 200, extra = {}) =>
  Response.json(body, {
    status,
    headers: { ...baseHeaders, "Cache-Control": "no-store", ...extra },
  });
class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
export const fail = (status, message) => {
  throw new HttpError(status, message);
};
const hex = (bytes) =>
  Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
const random = () => hex(crypto.getRandomValues(new Uint8Array(32)));
async function digest(value) {
  return hex(
    new Uint8Array(
      await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
    ),
  );
}
async function bodyOf(request) {
  if (
    request.headers.get("content-type")?.split(";")[0].trim() !==
    "application/json"
  )
    fail(415, "Bitte als JSON senden.");
  const reader = request.body?.getReader();
  if (!reader) fail(400, "Bewertung fehlt.");
  let size = 0;
  const chunks = [];
  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 2048) fail(413, "Die Anfrage ist zu groß.");
      chunks.push(value);
    }
  } finally {
    await reader.cancel().catch(() => {});
  }
  const bytes = new Uint8Array(size);
  let offset = 0;
  for (const chunk of chunks) {
    bytes.set(chunk, offset);
    offset += chunk.length;
  }
  try {
    const body = JSON.parse(new TextDecoder().decode(bytes));
    if (!body || typeof body !== "object" || Array.isArray(body))
      throw new Error();
    return body;
  } catch {
    fail(400, "Ungültige Bewertung.");
  }
}
function visitorCookie(request) {
  const token = request.headers
    .get("cookie")
    ?.match(/(?:^|;\s*)bg_visitor=([a-f0-9]{64})(?:;|$)/)?.[1];
  return token || null;
}

export class AppletState {
  constructor(ctx, { recordRatingCreated = () => {} } = {}) {
    this.recordRatingCreated = recordRatingCreated;
    this.ctx = ctx;
    this.sql = ctx.storage.sql;
    // Remove the retired synthetic-rating data; real visitor votes are untouched.
    this.sql.exec("DROP TABLE IF EXISTS demo_votes");
    this.sql.exec(`CREATE TABLE IF NOT EXISTS votes (
      visitor TEXT NOT NULL, stand TEXT NOT NULL, wine INTEGER NOT NULL CHECK(wine BETWEEN 1 AND 5),
      atmosphere INTEGER NOT NULL CHECK(atmosphere BETWEEN 1 AND 5), updated_at INTEGER NOT NULL,
      PRIMARY KEY(visitor, stand))`);
    // Added after launch: existing databases gain the nullable column once.
    try {
      this.sql.exec("ALTER TABLE votes ADD COLUMN price_cents INTEGER");
    } catch (error) {
      if (!/duplicate column/i.test(String(error?.message))) throw error;
    }
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS limits (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires INTEGER NOT NULL)",
    );
    this.sql.exec(
      "CREATE TABLE IF NOT EXISTS settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)",
    );
    this.sql.exec(
      "INSERT OR IGNORE INTO settings(key,value) VALUES (?,?)",
      "network-hmac-key",
      random(),
    );
    this.networkSecret = [
      ...this.sql.exec(
        "SELECT value FROM settings WHERE key=?",
        "network-hmac-key",
      ),
    ][0].value;
  }
  pruneVotes(now = Date.now()) {
    this.sql.exec(
      "DELETE FROM votes WHERE updated_at <= ?",
      now - VOTE_RETENTION_MS,
    );
  }
  async alarm() {
    const now = Date.now();
    this.sql.exec("DELETE FROM limits WHERE expires <= ?", now);
    this.pruneVotes(now);
    const next = [
      ...this.sql.exec(
        "SELECT MIN(expires) AS next FROM (SELECT expires FROM limits UNION ALL SELECT updated_at + ? AS expires FROM votes)",
        VOTE_RETENTION_MS,
      ),
    ][0].next;
    if (next !== null) await this.ctx.storage.setAlarm?.(next);
  }
  stats(id) {
    const row = [
      ...this.sql.exec(
        "SELECT COUNT(*) AS count, AVG(wine) AS wine, AVG(atmosphere) AS atmosphere FROM votes WHERE stand=?",
        id,
      ),
    ][0];
    // Median of the reported prices: robust against typos and outliers.
    const prices = [
      ...this.sql.exec(
        "SELECT price_cents FROM votes WHERE stand=? AND price_cents IS NOT NULL ORDER BY price_cents",
        id,
      ),
    ].map((p) => p.price_cents);
    return {
      count: row.count,
      wine: row.wine,
      atmosphere: row.atmosphere,
      price: prices.length ? prices[Math.floor((prices.length - 1) / 2)] : null,
      priceCount: prices.length,
    };
  }
  own(visitor) {
    return Object.fromEntries(
      [
        ...this.sql.exec(
          "SELECT stand,wine,atmosphere,price_cents FROM votes WHERE visitor=?",
          visitor,
        ),
      ].map((v) => [
        v.stand,
        { wine: v.wine, atmosphere: v.atmosphere, price: v.price_cents },
      ]),
    );
  }
  async networkKey(request, now) {
    // Use the platform-supplied address, never an arbitrary forwarded-for header.
    // Raw IP addresses are neither persisted nor logged. Hash rotates daily.
    const ip =
      request.headers.get("cf-connecting-ip") || "shared-local-network";
    const key = await crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(this.networkSecret),
      { name: "HMAC", hash: "SHA-256" },
      false,
      ["sign"],
    );
    const signature = await crypto.subtle.sign(
      "HMAC",
      key,
      new TextEncoder().encode(`${Math.floor(now / 86400000)}:${ip}`),
    );
    return hex(new Uint8Array(signature));
  }
  rateCheck(keys, now) {
    this.sql.exec("DELETE FROM limits WHERE expires <= ?", now);
    for (const [key, maximum] of keys) {
      const row = [
        ...this.sql.exec("SELECT count FROM limits WHERE key=?", key),
      ][0];
      if (row && row.count >= maximum)
        fail(
          429,
          "Kurz durchatmen! Bitte warte ein paar Minuten, bevor du weiter bewertest.",
        );
    }
    for (const [key, , ttl] of keys)
      this.sql.exec(
        "INSERT INTO limits(key,count,expires) VALUES (?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1",
        key,
        now + ttl,
      );
  }
  async publicWrite(request, scope, maximum) {
    if (request.method !== "POST") fail(405, "Methode nicht erlaubt.");
    const url = new URL(request.url);
    const origin = request.headers.get("origin");
    if ((origin && origin !== url.origin) ||
        request.headers.get("sec-fetch-site") === "cross-site")
      fail(403, "Bitte direkt in der App senden.");
    const input = await bodyOf(request);
    const now = Date.now();
    const network = await this.networkKey(request, now);
    this.rateCheck([[`${scope}:${network}`, maximum, 600000]], now);
    await this.ctx.storage.setAlarm?.(now + 600000);
    return input;
  }
  async fetch(request) {
    try {
      return await this.route(request);
    } catch (error) {
      if (!(error instanceof HttpError))
        console.error("Request failed:", error.message);
      return json(
        {
          error:
            error instanceof HttpError
              ? error.message
              : "Das hat leider nicht geklappt. Bitte versuch es noch einmal.",
        },
        error.status || 500,
        error.status === 429 ? { "Retry-After": "600" } : {},
      );
    }
  }
  async route(request) {
    const url = new URL(request.url),
      path = url.pathname;
    if (path === "/health" && request.method === "GET")
      return json({ ok: true, stands: stands.length });
    if (request.method === "GET" && path === "/api/bootstrap") {
      const token = visitorCookie(request);
      const visitor = token ? await digest(token) : null;
      this.pruneVotes();
      const summaries = stands.map(
        ({ id, name, area, standNumber, coordinates, thumbnail, images }) => ({
          id,
          name,
          area,
          standNumber,
          coordinates,
          thumbnail,
          imageCount: images.length,
          stats: this.stats(id),
        }),
      );
      return json({
        stands: summaries,
        votes: visitor ? this.own(visitor) : {},
      });
    }
    const detailId = path.startsWith("/api/stands/")
      ? path.slice("/api/stands/".length)
      : null;
    if (detailId && request.method === "GET") {
      const stand = byId.get(detailId);
      if (!stand) fail(404, "Diesen Stand gibt es hier nicht.");
      this.pruneVotes();
      return json({ ...stand, stats: this.stats(detailId) });
    }
    if (path === "/api/votes") {
      if (request.method !== "POST") fail(405, "Methode nicht erlaubt.");
      const origin = request.headers.get("origin");
      if (
        (origin && origin !== url.origin) ||
        request.headers.get("sec-fetch-site") === "cross-site"
      )
        fail(403, "Bitte direkt in der App bewerten.");
      const existing = visitorCookie(request);
      const input = await bodyOf(request);
      if (input.requestId !== undefined &&
          (typeof input.requestId !== "string" || !/^[a-f0-9-]{36}$/.test(input.requestId)))
        fail(400, "Ungültige Anfrage-ID.");
      // A stable per-submission ID also recovers a first-vote cookie when its
      // response was lost. No request ID is stored or included in events.
      const token = existing || (input.requestId
        ? await digest(`${this.networkSecret}:vote:${input.requestId}`)
        : random());
      if (!byId.has(input.standId)) fail(400, "Unbekannter Stand.");
      if (
        ![input.wine, input.atmosphere].every(
          (n) => Number.isInteger(n) && n >= 1 && n <= 5,
        )
      )
        fail(400, "Bitte vergib für beide Kategorien 1 bis 5 Sterne.");
      // The price is optional. A request without the field (older cached
      // clients) keeps a previously saved price; an explicit null removes it.
      const hasPrice = Object.hasOwn(input, "price");
      const price = hasPrice ? input.price : null;
      if (
        price !== null &&
        !(
          Number.isInteger(price) &&
          price >= PRICE_MIN_CENTS &&
          price <= PRICE_MAX_CENTS
        )
      )
        fail(400, "Bitte gib einen Preis zwischen 1 € und 15 € an.");
      const now = Date.now();
      const visitor = await digest(token),
        network = await this.networkKey(request, now);
      // No awaits after these checks: rate limits and upsert run without interleaving.
      this.pruneVotes(now);
      this.rateCheck(
        [
          [`visitor:${visitor}`, 8, 60000],
          [`network:${network}`, 30, 600000],
        ],
        now,
      );
      this.ctx.storage.transactionSync(() => {
        const exists = [...this.sql.exec(
          "SELECT 1 FROM votes WHERE visitor=? AND stand=?", visitor, input.standId,
        )].length > 0;
        this.sql.exec(
          "INSERT INTO votes(visitor,stand,wine,atmosphere,price_cents,updated_at) VALUES (?,?,?,?,?,?) ON CONFLICT(visitor,stand) DO UPDATE SET wine=excluded.wine,atmosphere=excluded.atmosphere,price_cents=CASE WHEN ? THEN excluded.price_cents ELSE votes.price_cents END,updated_at=excluded.updated_at",
          visitor, input.standId, input.wine, input.atmosphere, price, now,
          hasPrice ? 1 : 0,
        );
        if (!exists) this.recordRatingCreated(input.standId, now);
      });
      const saved = [
        ...this.sql.exec(
          "SELECT price_cents FROM votes WHERE visitor=? AND stand=?",
          visitor,
          input.standId,
        ),
      ][0];
      // Purge expired network counters even when no further votes arrive.
      await this.ctx.storage.setAlarm?.(now + 600000);
      return json(
        {
          stats: this.stats(input.standId),
          vote: {
            wine: input.wine,
            atmosphere: input.atmosphere,
            price: saved.price_cents,
          },
        },
        200,
        existing
          ? {}
          : {
              "Set-Cookie": `bg_visitor=${token}; HttpOnly; SameSite=Lax; Path=/; Max-Age=31536000${url.protocol === "https:" ? "; Secure" : ""}`,
            },
      );
    }
    fail(404, "Nicht gefunden.");
  }
}

export default {
  async fetch(request, env) {
    const path = new URL(request.url).pathname;
    const asset = assets[path],
      image = media[path];
    if (asset || image) {
      if (!["GET", "HEAD"].includes(request.method))
        return json({ error: "Methode nicht erlaubt." }, 405);
      const immutable =
        path.startsWith("/media/") || path.startsWith("/assets/");
      const etag = `"${path.split("/").pop()}"`;
      const headers = {
        ...baseHeaders,
        "Content-Type": asset
          ? asset.type
          : path.endsWith(".woff2")
            ? "font/woff2"
            : "image/webp",
        "Cache-Control": immutable
          ? "public, max-age=31536000, immutable"
          : "no-cache",
        ...(immutable ? { ETag: etag } : {}),
      };
      if (immutable && request.headers.get("if-none-match") === etag)
        return new Response(null, { status: 304, headers });
      let body = null;
      if (request.method !== "HEAD")
        body = asset
          ? asset.content
          : Uint8Array.from(atob(image), (c) => c.charCodeAt(0));
      return new Response(body, { headers });
    }
    if (!path.startsWith("/api/") && path !== "/health")
      return json({ error: "Nicht gefunden." }, 404);
    return env.APPLET_STATE.get(env.APPLET_STATE.idFromName("default")).fetch(
      request,
    );
  },
};
