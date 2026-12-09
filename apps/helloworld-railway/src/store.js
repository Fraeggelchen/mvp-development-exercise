import { schema, seed, read, increment } from "./app.js";

// Both bun:sqlite and node:sqlite expose this small prepared-statement interface.
export function createStore(db) {
  db.exec("PRAGMA journal_mode = WAL");
  db.exec("PRAGMA busy_timeout = 5000");
  db.exec(schema);
  db.exec(seed);
  const select = db.prepare(read);
  const update = db.prepare(increment);
  return {
    read: () => select.get(),
    // One SQL statement: no read/modify/write race between requests.
    increment: () => update.get(),
  };
}
