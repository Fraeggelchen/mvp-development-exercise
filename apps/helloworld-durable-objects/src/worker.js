import { createApp, schema, seed, read, increment } from "./app.js";

// The SQL storage and synchronous statements live inside one Durable Object.
export class Counter {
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
    const id = env.COUNTER.idFromName("default");
    return env.COUNTER.get(id).fetch(request);
  },
};
