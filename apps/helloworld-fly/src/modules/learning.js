// Learning module: activity events and the dashboard report.
// Events hold only an event ID, the event name, a stand ID and the server time:
// no IP addresses, cookies, account or browser identifiers, and no feedback text.
export const EVENT_NAMES = ["stand_viewed", "rating_created"];
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/;

const schema = `
CREATE TABLE IF NOT EXISTS events (
  id TEXT PRIMARY KEY CHECK (length(id) = 36),
  name TEXT NOT NULL CHECK (name IN ('stand_viewed', 'rating_created')),
  stand_id TEXT NOT NULL CHECK (length(stand_id) BETWEEN 1 AND 64),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;
CREATE INDEX IF NOT EXISTS events_by_name_stand ON events (name, stand_id);
`;

// Dependencies are passed in: the module never reads the product's tables.
export function createLearning(db, { isStand, standName = (id) => id }) {
  db.exec(schema);
  const insert = db.prepare(`INSERT INTO events (id, name, stand_id) VALUES (?, ?, ?)
    ON CONFLICT (id) DO NOTHING`);
  const byId = db.prepare("SELECT name, stand_id FROM events WHERE id = ?");
  const totals = db.prepare("SELECT name, COUNT(*) AS count FROM events GROUP BY name");
  const mostViewed = db.prepare(`SELECT stand_id AS standId, COUNT(*) AS views FROM events
    WHERE name = 'stand_viewed' GROUP BY stand_id ORDER BY views DESC, stand_id LIMIT 10`);

  return {
    // Public: only stand_viewed. A retry with the same ID is accepted but stored once.
    recordView(input) {
      const { id, name, standId } = input;
      if (name !== "stand_viewed") return { status: "invalid", error: "Only stand_viewed events can be sent." };
      if (typeof id !== "string" || !UUID.test(id)) return { status: "invalid", error: "Missing or invalid event ID." };
      if (typeof standId !== "string" || !isStand(standId)) return { status: "invalid", error: "Unknown stand." };
      if (insert.run(id, name, standId).changes === 1) return { status: "created" };
      const existing = byId.get(id);
      if (existing.name !== name || existing.stand_id !== standId) {
        return { status: "conflict", error: "This event ID was already used for a different event." };
      }
      return { status: "replayed" };
    },
    // Server-only, called synchronously inside the rating transaction.
    // Throws on failure so the rating rolls back with it.
    recordRatingCreated(standId) {
      insert.run(crypto.randomUUID(), "rating_created", standId);
    },
    report() {
      const counts = Object.fromEntries(EVENT_NAMES.map((name) => [name, 0]));
      for (const row of totals.all()) counts[row.name] = row.count;
      return {
        totals: counts,
        mostViewed: mostViewed.all().map((row) => ({ ...row, name: standName(row.standId) })),
      };
    },
  };
}

// Dashboard data. Feedback is optional and used only through its reporting interface.
export function learningReport({ learning, feedback }) {
  return { ...learning.report(), ...(feedback ? { feedback: feedback.report() } : {}) };
}
