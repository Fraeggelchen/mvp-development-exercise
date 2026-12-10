import { createApp } from "./app.js";
import { createStore } from "./store.js";
import { createMarketApp } from "./market-app.js";
import { createMarketStore } from "./market.js";

// One SQLite database for both: MarketBites handles its own paths, everything else
// (the Hello World counter and its /api/counter health check) falls through.
export function createSite(db, options) {
  const counter = createApp(createStore(db), options);
  const market = createMarketApp(createMarketStore(db), options);
  return async (request) => (await market(request)) ?? counter(request);
}
