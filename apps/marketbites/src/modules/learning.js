export function createLearning({ sql, isStand, fail }) {
  sql.exec(`CREATE TABLE IF NOT EXISTS events (
    id TEXT PRIMARY KEY, name TEXT NOT NULL CHECK(name IN ('stand_viewed','rating_created')),
    stand TEXT NOT NULL, created_at INTEGER NOT NULL)`);
  function record({ id, name, standId }, now = Date.now()) {
    if (typeof id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(id) ||
        !["stand_viewed", "rating_created"].includes(name) || !isStand(standId))
      fail(400, "Ungültiges Ereignis oder unbekannter Stand.");
    const existing = [...sql.exec("SELECT name,stand FROM events WHERE id=?", id)][0];
    if (existing) {
      if (existing.name !== name || existing.stand !== standId)
        fail(409, "Diese Ereignis-ID wurde bereits verwendet.");
      return;
    }
    sql.exec("INSERT INTO events(id,name,stand,created_at) VALUES (?,?,?,?)",
      id, name, standId, now);
  }
  return {
    recordView(input) {
      if (input.name !== "stand_viewed") fail(400, "Nur Standaufrufe können gesendet werden.");
      record(input);
    },
    recordRatingCreated(standId, now) {
      record({ id: crypto.randomUUID(), name: "rating_created", standId }, now);
    },
    report() {
      const totals = { stand_viewed: 0, rating_created: 0 };
      for (const row of sql.exec("SELECT name,COUNT(*) AS count FROM events GROUP BY name"))
        totals[row.name] = row.count;
      const mostViewed = [...sql.exec(
        "SELECT stand AS standId,COUNT(*) AS count FROM events WHERE name='stand_viewed' GROUP BY stand ORDER BY count DESC,stand LIMIT 10",
      )];
      return { totals, mostViewed };
    },
  };
}

// Feedback is optional and supplied through its reporting contract only.
export function learningReport({ learning, feedback, standName }) {
  const activity = learning.report();
  return {
    ...activity,
    mostViewed: activity.mostViewed.map((row) => ({ ...row, name: standName(row.standId) })),
    ...(feedback ? { feedback: feedback.report() } : {}),
  };
}
