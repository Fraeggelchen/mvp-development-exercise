import { createApp, schema, seed, read, increment } from "./app.js";

// Applet.one supports this SQLite-backed Durable Object interface; the existing
// MarketBites reference uses the same ctx.storage.sql API and routing pattern.
export class AppletState {
  constructor(ctx) {
    const sql = ctx.storage.sql;
    sql.exec(schema);
    sql.exec(seed);
    this.store = {
      read: () => [...sql.exec(read)][0],
      increment: () => [...sql.exec(increment)][0],
    };
    this.handle = createApp(this.store);
  }
  fetch(request) {
    return this.handle(request);
  }
}

export default {
  fetch(request, env) {
    // Never derive this name from a visitor or URL: one database per deployment.
    const id = env.APPLET_STATE.idFromName("default");
    return env.APPLET_STATE.get(id).fetch(request);
  },
};
