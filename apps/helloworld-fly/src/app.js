import { json, sendAsset, isCrossSite, createWriteLimiter } from "./http.js";

export const schema = `CREATE TABLE IF NOT EXISTS counter (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  value INTEGER NOT NULL CHECK (value >= 0 AND value <= 9007199254740991)
)`;
export const seed = "INSERT OR IGNORE INTO counter (id, value) VALUES (1, 0)";
export const read = "SELECT value FROM counter WHERE id = 1";
export const increment = "UPDATE counter SET value = value + 1 WHERE id = 1 RETURNING value";

const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Hello World · SQLite counter</title>
  <link rel="stylesheet" href="/style.css">
  <script src="/client.js" defer></script>
</head>
<body>
  <main>
    <p class="eyebrow">JavaScript + SQLite</p>
    <h1>Hello World</h1>
    <p>One shared counter. Every browser sees the same saved value.</p>
    <output id="counter" aria-live="polite" aria-label="Counter value">…</output>
    <button id="increment" disabled>+1</button>
    <p id="status" role="status">Loading…</p>
    <button id="refresh" class="secondary">Refresh value</button>
    <p class="hint">Refresh or redeploy: the value stays in SQLite.</p>
    <p class="hint"><a href="/">Back to MarketBites</a></p>
    <noscript>This demo needs JavaScript.</noscript>
  </main>
</body>
</html>`;

const css = `:root { font-family: system-ui, sans-serif; color: #17213a; background: #f0f3fa; }
* { box-sizing: border-box; }
body { margin: 0; min-height: 100svh; display: grid; place-items: center; padding: 1.5rem; }
main { width: min(100%, 30rem); padding: 2rem; background: white; border-radius: 1.5rem; box-shadow: 0 1rem 4rem #17213a12; text-align: center; }
h1 { margin: .5rem 0; font-size: 2.5rem; }
p { line-height: 1.5; }
.eyebrow { color: #4559a8; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; font-size: .8rem; }
output { display: block; font-size: clamp(2rem, 10vw, 4rem); font-weight: 750; margin: 1.5rem 0; overflow-wrap: anywhere; }
button { display: block; width: 100%; padding: .8rem 1rem; border: 0; border-radius: .75rem; background: #334dc5; color: white; font: inherit; font-weight: 700; cursor: pointer; }
button:disabled { opacity: .5; cursor: wait; }
button:focus-visible { outline: 3px solid #df9500; outline-offset: 3px; }
.secondary { background: #eef0fa; color: #334dc5; }
#status { min-height: 3em; font-size: .9rem; }
.hint { color: #566078; font-size: .85rem; }`;

const client = `const value = document.querySelector('#counter');
const increment = document.querySelector('#increment');
const refresh = document.querySelector('#refresh');
const status = document.querySelector('#status');
async function update(increase = false) {
  increment.disabled = refresh.disabled = true;
  status.textContent = increase ? 'Saving…' : 'Loading…';
  try {
    const response = await fetch(increase ? '/api/counter/increment' : '/api/counter', {
      method: increase ? 'POST' : 'GET', cache: 'no-store', credentials: 'omit'
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || 'Request failed.');
    value.textContent = String(data.value);
    status.textContent = 'Saved in SQLite. Shared by everyone.';
  } catch {
    status.textContent = increase
      ? 'Could not confirm the increment. Refresh to check before trying again.'
      : 'Could not load the counter. Try refreshing the value.';
  } finally {
    increment.disabled = refresh.disabled = false;
  }
}
increment.addEventListener('click', () => update(true));
refresh.addEventListener('click', () => update());
update();`;

// A small per-instance safety net, not production-grade abuse protection.
export function createApp(store, { now = Date.now, writesPerMinute = 120 } = {}) {
  const allowWrite = createWriteLimiter({ now, writesPerMinute });
  const assets = {
    "/counter": [html, "text/html; charset=utf-8"],
    "/style.css": [css, "text/css; charset=utf-8"],
    "/client.js": [client, "text/javascript; charset=utf-8"],
  };
  return async function fetch(request) {
    const url = new URL(request.url);
    const path = url.pathname;
    try {
      const asset = Object.hasOwn(assets, path) ? assets[path] : null;
      const allowed = asset ? "GET, HEAD" :
        path === "/api/counter" ? "GET" :
        path === "/api/counter/increment" ? "POST" : null;
      if (!allowed) return json({ error: "Not found." }, 404);
      if (!allowed.split(", ").includes(request.method)) {
        return json({ error: "Method not allowed." }, 405, { Allow: allowed });
      }
      if (asset) return sendAsset(request, ...asset);
      if (request.method === "POST") {
        if (isCrossSite(request, url)) {
          return json({ error: "Cross-origin writes are not allowed." }, 403);
        }
        if (!allowWrite()) {
          return json({ error: "Too many increments. Try again shortly." }, 429, { "Retry-After": "60" });
        }
        return json(store.increment());
      }
      return json(store.read());
    } catch (error) {
      console.error("Counter request failed:", error);
      return json({ error: "Counter unavailable. Please try again." }, 500);
    }
  };
}
