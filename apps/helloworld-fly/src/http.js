// Shared HTTP helpers for the counter and MarketBites handlers.
export const headers = {
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Referrer-Policy": "no-referrer",
  "Content-Security-Policy": "default-src 'none'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; base-uri 'none'; frame-ancestors 'none'; form-action 'none'",
};

export const json = (body, status = 200, extra = {}) =>
  Response.json(body, { status, headers: { ...headers, ...extra } });

export const sendAsset = (request, body, type, extra = {}) =>
  new Response(request.method === "HEAD" ? null : body, {
    headers: { ...headers, "Content-Type": type, ...extra },
  });

export function isCrossSite(request, url) {
  const origin = request.headers.get("Origin");
  return Boolean(origin && origin !== url.origin) ||
    request.headers.get("Sec-Fetch-Site") === "cross-site";
}

// A small per-instance safety net, not production-grade abuse protection.
// A single global bucket bounds writes without cookies, visitor IDs or IP storage.
export function createWriteLimiter({ now = Date.now, writesPerMinute = 120 } = {}) {
  let windowStart = now();
  let writes = 0;
  return function allowWrite() {
    if (now() - windowStart >= 60_000) { windowStart = now(); writes = 0; }
    if (writes >= writesPerMinute) return false;
    writes++;
    return true;
  };
}
