// Independent of ratings, stands and the learning module.
export function createFeedback({ sql, fail }) {
  sql.exec(`CREATE TABLE IF NOT EXISTS feedback (
    id INTEGER PRIMARY KEY, answer TEXT NOT NULL CHECK(answer IN ('yes','no')),
    text TEXT NOT NULL CHECK(length(text) <= 500), created_at INTEGER NOT NULL)`);
  // Idempotent data migration for the previously seeded workshop comments.
  const oldDemoLabel = "[DEMO — erfunden]";
  sql.exec(
    "UPDATE feedback SET text = ? || substr(text, length(?) + 1) WHERE substr(text, 1, length(?)) = ?",
    "[demo]", oldDemoLabel, oldDemoLabel, oldDemoLabel,
  );
  return {
    submit({ answer, text = "" }) {
      if (!["yes", "no"].includes(answer) || typeof text !== "string" || text.length > 500)
        fail(400, "Bitte wähle Ja oder Nein und verwende höchstens 500 Zeichen.");
      sql.exec("INSERT INTO feedback(answer,text,created_at) VALUES (?,?,?)",
        answer, text.trim(), Date.now());
    },
    report() {
      const totals = { yes: 0, no: 0 };
      for (const row of sql.exec("SELECT answer, COUNT(*) AS count FROM feedback GROUP BY answer"))
        totals[row.answer] = row.count;
      const responses = [...sql.exec(
        "SELECT answer,text,created_at AS createdAt FROM feedback WHERE text != '' ORDER BY created_at DESC,id DESC LIMIT 20",
      )];
      return { totals, responses };
    },
  };
}
