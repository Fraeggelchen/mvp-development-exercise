import { readFileSync } from "node:fs";
import { json, sendAsset, createWriteLimiter, readJsonWrite, tooManyWrites } from "./http.js";
import { renderPage, css, client } from "./market-ui.js";
import { standArt } from "./market-art.js";

const ART_PATH = /^\/art\/([a-z0-9-]{1,64})\.svg$/;
const RATING_PATH = /^\/api\/stands\/([^/]+)\/ratings$/;
const STAND_ID = /^[a-z0-9-]{1,64}$/;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;
const MAX_BODY_CHARS = 1024;

// Static files from public/, read once at startup. Unhashed names, so cache for a day only.
const publicDir = new URL("../public/", import.meta.url);
const staticCache = { "Cache-Control": "public, max-age=86400" };
const staticFiles = Object.fromEntries(
  ["images/weihnachtsmarkt.webp", "images/weihnachtsmarkt-800.webp"].map((file) =>
    [`/${file}`, [readFileSync(new URL(file, publicDir)), "image/webp", staticCache]]),
);

// Returns null for paths it does not own, so the site can fall through to the counter.
// pageSlot is the UI slot for optional modules (extra <link>/<script>/markup); core leaves it empty.
export function createMarketApp(store, { now = Date.now, writesPerMinute = 120, pageSlot = "" } = {}) {
  const allowWrite = createWriteLimiter({ now, writesPerMinute });
  const assets = {
    "/": [renderPage(pageSlot), "text/html; charset=utf-8"],
    "/market.css": [css, "text/css; charset=utf-8"],
    "/market.js": [client, "text/javascript; charset=utf-8"],
  };

  async function submitRating(request, url, standId) {
    const { body, response } = await readJsonWrite(request, url, { maxChars: MAX_BODY_CHARS });
    if (response) return response;
    const { score, submissionId } = body;
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      return json({ error: "Choose a whole number of stars from 1 to 5." }, 400);
    }
    if (typeof submissionId !== "string" || !UUID.test(submissionId)) {
      return json({ error: "Missing or invalid submission ID." }, 400);
    }
    if (!STAND_ID.test(standId)) return json({ error: "Unknown stand." }, 404);
    if (!allowWrite()) return tooManyWrites("ratings");
    const result = store.rate(standId, score, submissionId);
    switch (result.status) {
      case "unknown-stand": return json({ error: "Unknown stand." }, 404);
      case "conflict": return json({ error: "This submission ID was already used for a different rating." }, 409);
      case "created": return json({ stand: result.stand, replayed: false }, 201);
      default: return json({ stand: result.stand, replayed: true });
    }
  }

  return async function fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    const art = path.match(ART_PATH);
    const asset = Object.hasOwn(assets, path) ? assets[path] :
      Object.hasOwn(staticFiles, path) ? staticFiles[path] :
      art && Object.hasOwn(standArt, art[1]) ? [standArt[art[1]], "image/svg+xml"] : null;
    const rating = path.match(RATING_PATH);
    const allowed = asset ? "GET, HEAD" : path === "/api/stands" ? "GET" : rating ? "POST" : null;
    if (!allowed) return null;
    try {
      if (!allowed.split(", ").includes(request.method)) {
        return json({ error: "Method not allowed." }, 405, { Allow: allowed });
      }
      if (asset) return sendAsset(request, ...asset);
      if (rating) return await submitRating(request, url, rating[1]);
      return json({ stands: store.listStands() });
    } catch (error) {
      console.error("MarketBites request failed:", error);
      return json({ error: "MarketBites is unavailable. Please try again." }, 500);
    }
  };
}
