// MarketBites storage: fictional stands plus one overall 1–5 rating per submission.
// Everything is CREATE ... IF NOT EXISTS / ON CONFLICT DO NOTHING, so restarts and
// redeploys extend an existing database without touching its data.
export const marketSchema = `
CREATE TABLE IF NOT EXISTS stands (
  id TEXT PRIMARY KEY CHECK (id GLOB '[a-z0-9-]*' AND length(id) BETWEEN 1 AND 64),
  name TEXT NOT NULL CHECK (length(name) BETWEEN 1 AND 100),
  description TEXT NOT NULL CHECK (length(description) <= 500),
  location TEXT NOT NULL CHECK (length(location) BETWEEN 1 AND 100),
  category TEXT NOT NULL CHECK (category IN ('food', 'drinks', 'both'))
) STRICT;
CREATE TABLE IF NOT EXISTS ratings (
  id INTEGER PRIMARY KEY,
  submission_id TEXT NOT NULL UNIQUE CHECK (length(submission_id) = 36),
  stand_id TEXT NOT NULL REFERENCES stands(id),
  score INTEGER NOT NULL CHECK (score BETWEEN 1 AND 5),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT;
CREATE INDEX IF NOT EXISTS ratings_by_stand ON ratings (stand_id);
`;

// Fictional market and stands for the exercise.
export const marketName = "Weihnachtsmarkt";
export const seedStands = [
  { id: "golden-dumpling", name: "Golden Dumpling House", category: "food", location: "Row A, stand 3",
    description: "Hand-folded dumplings with chili oil, steamed or pan-fried while you wait." },
  { id: "fizz-and-pine", name: "Fizz & Pine", category: "drinks", location: "Row B, stand 1",
    description: "House-made lemonades, herbal spritzers and alcohol-free cocktails." },
  { id: "smokestack-grill", name: "Smokestack Grill", category: "food", location: "Row A, stand 7",
    description: "Slow-smoked brisket buns and grilled halloumi with pickled onions." },
  { id: "night-owl-coffee", name: "Night Owl Coffee Cart", category: "both", location: "Entrance, by the fountain",
    description: "Single-origin coffee, chai and fresh Belgian waffles until late." },
  { id: "mango-tango", name: "Mango Tango Bowls", category: "both", location: "Row C, stand 2",
    description: "Smoothie bowls, cold-pressed juices and fruit skewers." },
];

const summaryColumns = `s.id, s.name, s.description, s.location, s.category,
  COUNT(r.id) AS ratingCount, ROUND(AVG(r.score), 2) AS average
  FROM stands s LEFT JOIN ratings r ON r.stand_id = s.id`;

// Works with both bun:sqlite (server) and node:sqlite (tests).
// onRatingCreated runs synchronously inside the rating transaction, only for a new rating;
// if it throws, the rating is rolled back too. Core leaves it as a no-op.
export function createMarketStore(db, { stands = seedStands, onRatingCreated = () => {} } = {}) {
  db.exec("PRAGMA foreign_keys = ON");
  db.exec(marketSchema);
  const seed = db.prepare(`INSERT INTO stands (id, name, description, location, category)
    VALUES (?, ?, ?, ?, ?) ON CONFLICT (id) DO NOTHING`);
  for (const s of stands) seed.run(s.id, s.name, s.description, s.location, s.category);

  const list = db.prepare(`SELECT ${summaryColumns} GROUP BY s.id ORDER BY s.name`);
  const one = db.prepare(`SELECT ${summaryColumns} WHERE s.id = ? GROUP BY s.id`);
  const insert = db.prepare(`INSERT INTO ratings (submission_id, stand_id, score)
    VALUES (?, ?, ?) ON CONFLICT (submission_id) DO NOTHING`);
  const bySubmission = db.prepare("SELECT stand_id, score FROM ratings WHERE submission_id = ?");
  const getStand = (id) => one.get(id) ?? null;

  return {
    listStands: () => list.all(),
    getStand,
    // Idempotent: the submission ID makes a retried request a no-op, and the
    // UNIQUE constraint keeps that true even if two retries arrive together.
    rate(standId, score, submissionId) {
      if (!getStand(standId)) return { status: "unknown-stand" };
      db.exec("BEGIN IMMEDIATE");
      try {
        if (insert.run(submissionId, standId, score).changes === 1) {
          onRatingCreated(standId);
          db.exec("COMMIT");
          return { status: "created", stand: getStand(standId) };
        }
        db.exec("COMMIT");
      } catch (error) {
        db.exec("ROLLBACK");
        throw error;
      }
      const existing = bySubmission.get(submissionId);
      if (existing.stand_id !== standId || existing.score !== score) return { status: "conflict" };
      return { status: "replayed", stand: getStand(standId) };
    },
  };
}
