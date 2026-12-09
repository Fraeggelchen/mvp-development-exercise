import assert from "node:assert/strict";
import worker, { Counter } from "../src/worker.js";
import { createApp } from "../src/app.js";

export function makeApp(db, options) {
  const state = new Counter({ storage: { sql: {
    exec(query, ...params) { return db.prepare(query).all(...params); },
  } } });
  if (options) state.handle = createApp(state.store, options);
  const env = { COUNTER: {
    idFromName(name) { assert.equal(name, "default"); return name; },
    get(id) { assert.equal(id, "default"); return state; },
  } };
  return (request) => worker.fetch(request, env);
}
