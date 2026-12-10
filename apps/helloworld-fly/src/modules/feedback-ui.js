import { MAX_FEEDBACK_TEXT } from "./feedback.js";

// Markup for the host page's UI slot. Floating lower-right button + non-modal panel.
export const feedbackWidget = `
  <div class="fb" lang="de">
    <section class="fb-panel" id="fb-panel" role="dialog" aria-labelledby="fb-title" hidden>
      <form id="fb-form" novalidate>
        <div class="fb-head">
          <h2 id="fb-title">Hilft dir das?</h2>
          <button type="button" class="fb-close" id="fb-close" aria-label="Feedback schließen">×</button>
        </div>
        <p class="fb-sub">Hilft dir MarketBites bei der Wahl eines Stands?</p>
        <fieldset class="fb-answer">
          <legend class="visually-hidden">Deine Antwort</legend>
          <input type="radio" name="answer" id="fb-yes" value="yes"><label for="fb-yes">Ja</label>
          <input type="radio" name="answer" id="fb-no" value="no"><label for="fb-no">Nein</label>
        </fieldset>
        <label for="fb-text" class="fb-label">Kommentar (optional)</label>
        <textarea id="fb-text" name="text" maxlength="${MAX_FEEDBACK_TEXT}" rows="3" aria-describedby="fb-count fb-note"></textarea>
        <p id="fb-count" class="fb-count">0 / ${MAX_FEEDBACK_TEXT}</p>
        <p id="fb-note" class="fb-note">Antworten sind öffentlich im <a href="/learning">Demo-Dashboard</a> sichtbar.
          Bitte keine persönlichen oder sensiblen Angaben.</p>
        <button type="submit" id="fb-submit">Absenden</button>
        <p id="fb-status" class="fb-status" role="status" aria-live="polite"></p>
      </form>
    </section>
    <button type="button" class="fb-toggle" id="fb-toggle" aria-expanded="false" aria-controls="fb-panel">Feedback</button>
  </div>
  <link rel="stylesheet" href="/feedback.css">
  <script src="/feedback.js" defer></script>`;

export const feedbackCss = `body { padding-bottom: 6rem; }
.fb { position: fixed; right: max(1rem, env(safe-area-inset-right)); bottom: max(1rem, env(safe-area-inset-bottom));
  z-index: 20; display: flex; flex-direction: column; align-items: flex-end; gap: .75rem; }
.fb-toggle { box-shadow: 0 .5rem 1.5rem #10442a55; border: 2px solid var(--gold, #f2c14e); border-radius: 2rem; padding: .75rem 1.25rem; }
.fb-panel { width: min(22rem, calc(100vw - 2rem)); max-height: calc(100svh - 6rem); overflow: auto;
  background: #fff; color: #1d2a22; border-radius: 1rem; border: 2px solid #1e6b3a; border-top: .4rem solid #b3121f;
  box-shadow: 0 1rem 3rem #10442a40; padding: 1rem 1.1rem; }
.fb-panel[hidden] { display: none; }
.fb-head { display: flex; justify-content: space-between; align-items: center; gap: .5rem; }
.fb-head h2 { margin: 0; font-size: 1.2rem; color: #10442a; }
.fb-close { background: transparent; color: #1d2a22; font-size: 1.5rem; line-height: 1; padding: .2rem .55rem; }
.fb-close:hover { background: #eef3ef; }
.fb-sub { margin: .25rem 0 .75rem; color: #4d5b52; font-size: .9rem; }
.fb-answer { border: 0; margin: 0 0 .75rem; padding: 0; display: flex; gap: .5rem; }
.fb-answer input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.fb-answer label { flex: 1; text-align: center; padding: .55rem; border-radius: .6rem; border: 2px solid #b9c7bd; cursor: pointer; font-weight: 700; }
.fb-answer input:checked + label { background: #f2c14e; border-color: #c9952a; }
.fb-answer input:focus-visible + label { outline: 3px solid #b3121f; outline-offset: 2px; }
.fb-label { display: block; font-weight: 700; font-size: .9rem; margin-bottom: .3rem; }
.fb textarea { width: 100%; font: inherit; padding: .5rem; border-radius: .6rem; border: 2px solid #b9c7bd; resize: vertical; }
.fb-count { text-align: right; font-size: .75rem; color: #4d5b52; margin: .15rem 0 .4rem; }
.fb-note { font-size: .8rem; color: #4d5b52; margin-bottom: .75rem; }
#fb-submit { width: 100%; }
.fb-status { min-height: 1.4em; font-size: .9rem; margin-top: .5rem; }
.fb-status.error { color: #7d0b14; font-weight: 700; }`;

// Wrapped in its own scope: classic scripts share globals with the product's script.
export const feedbackClient = `(() => {
const toggle = document.querySelector('#fb-toggle');
const panel = document.querySelector('#fb-panel');
const form = document.querySelector('#fb-form');
const closeButton = document.querySelector('#fb-close');
const text = document.querySelector('#fb-text');
const count = document.querySelector('#fb-count');
const submit = document.querySelector('#fb-submit');
const status = document.querySelector('#fb-status');
// The automatic invitation happens at most once per page load; reloading resets it.
let invited = false;

function setStatus(message, isError = false) {
  status.textContent = message;
  status.classList.toggle('error', isError);
}
function updateCount() { count.textContent = text.value.length + ' / ${MAX_FEEDBACK_TEXT}'; }
function open(moveFocus = true) {
  panel.hidden = false;
  toggle.setAttribute('aria-expanded', 'true');
  if (moveFocus) (form.querySelector('input[name=answer]:checked') || form.querySelector('input[name=answer]')).focus();
}
function close() {
  panel.hidden = true;
  toggle.setAttribute('aria-expanded', 'false');
  toggle.focus();
}
// Closing only hides the panel, so the draft is kept for manual reopening.
toggle.addEventListener('click', () => (panel.hidden ? open() : close()));
closeButton.addEventListener('click', close);
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !panel.hidden) close();
});
text.addEventListener('input', updateCount);
document.addEventListener('marketbites:rating-saved', () => {
  if (invited) return;
  invited = true;
  if (panel.hidden) open(false);
});
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const answer = form.elements.answer.value;
  if (!answer) return setStatus('Bitte wähle Ja oder Nein.', true);
  submit.disabled = true;
  setStatus('Wird gesendet …');
  try {
    const response = await fetch('/api/feedback', {
      method: 'POST', cache: 'no-store', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ answer, text: text.value }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 429 || response.status >= 500) throw new Error(data.error);
    if (!response.ok) return setStatus(data.error || 'Das Feedback wurde abgelehnt.', true);
    form.reset();
    updateCount();
    setStatus('Danke für dein Feedback!');
  } catch {
    setStatus('Senden fehlgeschlagen. Deine Eingabe bleibt erhalten, bitte erneut senden.', true);
  } finally {
    submit.disabled = false;
  }
});
})();`;
