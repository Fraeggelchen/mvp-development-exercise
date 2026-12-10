import { test } from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { AppletState as CoreState } from "../src/core.js";
import { AppletState as LearningState } from "../src/learning.js";
import { stands } from "../generated/stands.js";

function context(db) {
  return {
    storage: {
      transactionSync(callback) {
        db.exec("SAVEPOINT rating");
        try {
          const result = callback();
          db.exec("RELEASE rating");
          return result;
        } catch (error) {
          db.exec("ROLLBACK TO rating; RELEASE rating");
          throw error;
        }
      },
      sql: { exec: (query, ...params) => db.prepare(query).all(...params) },
    },
  };
}

for (const [variant, State] of [["core", CoreState], ["learning", LearningState]]) {
  test(`${variant}: only the learning composition mounts module tables and routes`, async () => {
    const db = new DatabaseSync(":memory:");
    try {
      const state = new State(context(db));
      const tables = db.prepare(
        "SELECT name FROM sqlite_master WHERE type='table' ORDER BY name",
      ).all().map((row) => row.name);
      assert.deepEqual(tables, variant === "core"
        ? ["limits", "settings", "votes"]
        : ["events", "feedback", "limits", "settings", "votes"]);
      for (const path of ["/api/feedback", "/api/events", "/api/learning"]) {
        const response = await state.fetch(new Request(`https://example.test${path}`));
        assert.equal(response.status, variant === "core" ? 404 : path === "/api/learning" ? 200 : 405);
      }
    } finally {
      db.close();
    }
  });
}

test("core to learning preserves existing ratings and database settings", async () => {
  const db = new DatabaseSync(":memory:");
  try {
    const core = new CoreState(context(db));
    const response = await core.fetch(new Request("https://example.test/api/votes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ standId: stands[0].id, wine: 4, atmosphere: 5 }),
    }));
    assert.equal(response.status, 200);
    const votes = db.prepare("SELECT * FROM votes").all();
    const settings = db.prepare("SELECT * FROM settings").all();

    const learning = new LearningState(context(db));
    assert.deepEqual(db.prepare("SELECT * FROM votes").all(), votes);
    assert.deepEqual(db.prepare("SELECT * FROM settings").all(), settings);
    assert.equal(db.prepare("SELECT COUNT(*) AS count FROM events").get().count, 0);
    const bootstrap = await learning.fetch(new Request("https://example.test/api/bootstrap", {
      headers: { Cookie: response.headers.get("set-cookie").split(";")[0] },
    }));
    const data = await bootstrap.json();
    assert.equal(data.stands[0].stats.count, 1);
    assert.deepEqual(data.votes[stands[0].id], { wine: 4, atmosphere: 5, price: null });
  } finally {
    db.close();
  }
});
