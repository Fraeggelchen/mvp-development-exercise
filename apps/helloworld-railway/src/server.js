import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { createApp } from "./app.js";
import { createStore } from "./store.js";

// Deployments must set this to a path inside their persistent volume.
const filename = process.env.DATABASE_PATH || "./data/counter.sqlite";
mkdirSync(dirname(filename), { recursive: true });
const db = new Database(filename, { create: true });
const server = Bun.serve({
  hostname: "0.0.0.0",
  port: Number(process.env.PORT || 3000),
  fetch: createApp(createStore(db)),
});
console.log(`Hello World listening on ${server.url}; SQLite: ${filename}`);

for (const signal of ["SIGTERM", "SIGINT"]) {
  process.on(signal, async () => {
    await server.stop(false);
    db.close();
    process.exit(0);
  });
}
