import { useEffect, useRef, useState } from "preact/hooks";

export function FeedbackPrompt({ trigger = 0 }: { trigger?: number }) {
  const [open, setOpen] = useState(false);
  const [answer, setAnswer] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const prompted = useRef(false);
  const launcher = useRef<HTMLButtonElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);

  function show() {
    setOpen(true);
  }
  function dismiss() {
    setOpen(false);
    launcher.current?.focus();
  }

  useEffect(() => {
    if (trigger > 0 && !prompted.current) {
      prompted.current = true;
      setOpen(true);
    }
  }, [trigger]);

  useEffect(() => {
    if (!open) return;
    closeButton.current?.focus();
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape") dismiss();
    };
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, [open]);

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

  return <aside class="feedback-widget" aria-label="Feedback">
    {open && <section id="feedback-panel" class="learning-panel feedback-panel"
      role="dialog" aria-labelledby="feedback-title">
      <button ref={closeButton} class="feedback-close" type="button"
        aria-label="Feedback schließen" onClick={dismiss}>×</button>
      <h2 id="feedback-title">War MarketBites hilfreich?</h2>
      {done ? <p role="status">Danke für dein Feedback!</p> : <form onSubmit={submit}>
        <fieldset disabled={sending}>
          <legend>Hat dir die App bei der Auswahl eines Standes geholfen?</legend>
          {[["yes", "Ja"], ["no", "Nein"]].map(([value, label]) =>
            <label key={value}><input type="radio" name="useful" value={value}
              checked={answer === value} onChange={() => setAnswer(value)} required /> {label}</label>)}
          <label class="feedback-text">Kommentar (optional, maximal 500 Zeichen)
            <textarea maxLength={500} value={text} onInput={(event) => setText(event.currentTarget.value)} />
          </label>
          <button class="button primary" type="submit" disabled={!answer || sending}>
            {sending ? "Wird gesendet …" : "Feedback senden"}
          </button>
        </fieldset>
        {error && <p role="alert">{error} Bitte erneut senden.</p>}
      </form>}
    </section>}
    <button ref={launcher} type="button" class="button primary feedback-launcher"
      aria-expanded={open} aria-controls="feedback-panel" aria-haspopup="dialog"
      onClick={() => open ? dismiss() : show()}>Feedback</button>
  </aside>;
}
