// Feedback module: "Hilft dir das?" Yes/No plus optional text.
// Independent of stands, ratings and the learning module. Stores no visitor identifiers.
export const MAX_FEEDBACK_TEXT = 500;

const schema = `CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY,
  answer TEXT NOT NULL CHECK (answer IN ('yes', 'no')),
  text TEXT NOT NULL DEFAULT '' CHECK (length(text) <= ${MAX_FEEDBACK_TEXT}),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
) STRICT`;

export function createFeedback(db) {
  db.exec(schema);
  const insert = db.prepare("INSERT INTO feedback (answer, text) VALUES (?, ?)");
  const totals = db.prepare("SELECT answer, COUNT(*) AS count FROM feedback GROUP BY answer");
  const latest = db.prepare(`SELECT answer, text, created_at AS createdAt FROM feedback
    WHERE text != '' ORDER BY id DESC LIMIT 20`);

  return {
    // Every submission is stored; there is deliberately no deduplication.
    submit(input) {
      const { answer, text = "" } = input;
      if (answer !== "yes" && answer !== "no") return { error: "Bitte wähle Ja oder Nein." };
      if (typeof text !== "string" || text.length > MAX_FEEDBACK_TEXT) {
        return { error: `Der Kommentar darf höchstens ${MAX_FEEDBACK_TEXT} Zeichen haben.` };
      }
      insert.run(answer, text.trim());
      return { ok: true };
    },
    // Reporting interface for the dashboard; callers never query the table directly.
    report() {
      const counts = { yes: 0, no: 0 };
      for (const row of totals.all()) counts[row.answer] = row.count;
      return { totals: counts, comments: latest.all() };
    },
  };
}
