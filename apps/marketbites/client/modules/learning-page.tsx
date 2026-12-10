import { useEffect, useState } from "preact/hooks";

type Report = {
  totals: { stand_viewed: number; rating_created: number };
  mostViewed: { standId: string; name: string; count: number }[];
  feedback?: {
    totals: { yes: number; no: number };
    responses: { answer: string; text: string; createdAt: number }[];
  };
};

export function LearningPage() {
  const [data, setData] = useState<Report | null>(null);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    let alive = true;
    setError("");
    setData(null);
    fetch("/api/learning").then(async (response) => {
      if (!response.ok) throw new Error("Dashboard konnte nicht geladen werden.");
      return response.json();
    }).then((report) => { if (alive) setData(report); })
      .catch(() => { if (alive) setError("Dashboard konnte nicht geladen werden."); });
    return () => { alive = false; };
  }, [retry]);
  return <main class="learning-panel page-width">
    <a href="/">← MarketBites</a>
    <h1>Learning-Dashboard</h1>
    <p>Öffentliche Workshop-Demo. Bitte nur Demo-Daten verwenden.</p>
    <p>Counts are actions, not unique visitors. Workshop activity is demo data.</p>
    <p>Aufrufe und Bewertungen allein beweisen nicht, dass die App hilfreich ist.</p>
    <button class="button secondary" onClick={() => setRetry((n) => n + 1)}>Aktualisieren</button>
    {error ? <p role="alert">{error} Bitte erneut aktualisieren.</p> : !data ?
      <p role="status">Wird geladen …</p> : <>
        <h2>Aktivität seit Beginn der Erfassung</h2>
        <dl><dt>Standaufrufe</dt><dd data-testid="view-total">{data.totals.stand_viewed}</dd>
          <dt>Neue Bewertungen</dt><dd data-testid="rating-total">{data.totals.rating_created}</dd></dl>
        <h2>Meistgesehene Stände</h2>
        {data.mostViewed.length ? <table><thead><tr><th>Stand</th><th>Aufrufe</th></tr></thead>
          <tbody>{data.mostViewed.map((stand) => <tr key={stand.standId}>
            <td>{stand.name}</td><td>{stand.count}</td></tr>)}</tbody></table> : <p>Noch keine Standaufrufe.</p>}
        {data.feedback && <>
          <h2>Feedback</h2>
          <dl><dt>Ja</dt><dd data-testid="feedback-yes">{data.feedback.totals.yes}</dd>
            <dt>Nein</dt><dd>{data.feedback.totals.no}</dd></dl>
          <h3>Letzte Kommentare</h3>
          {data.feedback.responses.length ? <table><thead><tr><th>Zeit</th><th>Antwort</th><th>Kommentar</th></tr></thead>
            <tbody>{data.feedback.responses.map((response, index) => <tr key={index}>
              <td>{new Date(response.createdAt).toLocaleString("de-DE")}</td>
              <td>{response.answer === "yes" ? "Ja" : "Nein"}</td><td>{response.text}</td>
            </tr>)}</tbody></table> : <p>Noch keine Kommentare.</p>}
        </>}
      </>}
  </main>;
}
