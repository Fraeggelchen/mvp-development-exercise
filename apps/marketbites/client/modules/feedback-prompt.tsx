import { useState } from "preact/hooks";

export function FeedbackPrompt() {
  const [answer, setAnswer] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  async function submit(event: SubmitEvent) {
    event.preventDefault();
    if (sending) return;
    setSending(true);
    setError("");
    try {
      const response = await fetch("/api/feedback", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ answer, text }),
      });
      if (!response.ok) throw new Error((await response.json()).error);
      setDone(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Senden fehlgeschlagen.");
    } finally {
      setSending(false);
    }
  }
  return <section class="learning-panel page-width" aria-labelledby="feedback-title">
    <h2 id="feedback-title">War MarketBites hilfreich?</h2>
    {done ? <p role="status">Danke für dein Feedback!</p> : <form onSubmit={submit}>
      <fieldset disabled={sending}>
        <legend>Hat dir die App bei der Auswahl eines Standes geholfen?</legend>
        {[['yes', 'Ja'], ['no', 'Nein']].map(([value, label]) =>
          <label key={value}><input type="radio" name="useful" value={value}
            checked={answer === value} onChange={() => setAnswer(value)} required /> {label}</label>)}
        <label class="feedback-text">Kommentar (optional, maximal 500 Zeichen)
          <textarea maxLength={500} value={text} onInput={(event) => setText(event.currentTarget.value)} />
        </label>
        <p>Demo: Dein Feedback ist im <a href="/learning">Learning-Dashboard</a> öffentlich sichtbar.
          Bitte keine persönlichen oder sensiblen Informationen eingeben.</p>
        <button class="button primary" type="submit" disabled={!answer || sending}>
          {sending ? "Wird gesendet …" : "Feedback senden"}
        </button>
      </fieldset>
      {error && <p role="alert">{error} Bitte erneut senden.</p>}
    </form>}
    <a href="/learning">Learning-Dashboard öffnen</a>
  </section>;
}
