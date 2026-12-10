// Browser side of the learning module: stand-view events and the public dashboard.

// Sends stand_viewed when the product signals that a visitor chose a stand.
// Fire-and-forget: failures never block browsing; retries reuse the same event ID.
// Wrapped in its own scope: classic scripts share globals with the product's script.
export const eventsClient = `(() => {
function sendView(body, attempt = 0) {
  fetch('/api/events', {
    method: 'POST', cache: 'no-store', credentials: 'omit', keepalive: true,
    headers: { 'Content-Type': 'application/json' }, body,
  }).then((response) => {
    if (response.status === 429 || response.status >= 500) throw new Error('retry');
  }).catch(() => {
    if (attempt < 2) setTimeout(() => sendView(body, attempt + 1), 1000 * 3 ** attempt);
  });
}
document.addEventListener('marketbites:stand-details-shown', (event) => {
  sendView(JSON.stringify({ id: crypto.randomUUID(), name: 'stand_viewed', standId: event.detail.standId }));
});
})();`;

export const eventsSlot = `
  <script src="/learning-events.js" defer></script>`;

export const dashboardPage = `<!doctype html>
<html lang="de">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>Learning-Dashboard · MarketBites</title>
  <link rel="stylesheet" href="/learning.css">
  <script src="/learning.js" defer></script>
</head>
<body>
  <main>
    <header>
      <p class="eyebrow">MarketBites · Learning</p>
      <h1>Learning-Dashboard</h1>
      <p><strong>Lernfrage:</strong> Finden Besucher MarketBites hilfreich, wenn sie einen Essens- oder Getränkestand auswählen?</p>
      <p class="note" role="note"><strong>Zählungen sind Aktionen, keine Personen.</strong>
        Workshop-Aktivität ist Demo-Datenmaterial, kein Nachweis für echte Nachfrage.</p>
    </header>
    <section aria-labelledby="activity-title">
      <h2 id="activity-title">Aktivität seit Beginn der Messung</h2>
      <dl class="totals">
        <div><dt>Standaufrufe</dt><dd id="views">–</dd></div>
        <div><dt>Neue Bewertungen</dt><dd id="ratings">–</dd></div>
      </dl>
    </section>
    <section aria-labelledby="viewed-title">
      <h2 id="viewed-title">Meistgesehene Stände</h2>
      <table>
        <thead><tr><th scope="col">Stand</th><th scope="col" class="num">Aufrufe</th></tr></thead>
        <tbody id="most-viewed"><tr><td colspan="2">Wird geladen …</td></tr></tbody>
      </table>
    </section>
    <section aria-labelledby="feedback-title" id="feedback-section">
      <h2 id="feedback-title">Feedback: „Hilft dir das?“</h2>
      <dl class="totals">
        <div><dt>Ja</dt><dd id="yes">–</dd></div>
        <div><dt>Nein</dt><dd id="no">–</dd></div>
      </dl>
      <h3>Letzte Kommentare</h3>
      <table>
        <thead><tr><th scope="col">Zeitpunkt</th><th scope="col">Antwort</th><th scope="col">Kommentar</th></tr></thead>
        <tbody id="comments"><tr><td colspan="3">Wird geladen …</td></tr></tbody>
      </table>
    </section>
    <p id="status" role="status" aria-live="polite"></p>
    <footer>
      <button type="button" id="refresh">Aktualisieren</button>
      <a href="/">Zurück zu MarketBites</a>
    </footer>
  </main>
</body>
</html>`;

export const dashboardCss = `:root { font-family: system-ui, sans-serif; color: #1d2a22; background: #fff; }
* { box-sizing: border-box; }
body { margin: 0; padding: 1.5rem; }
main { width: min(100%, 52rem); margin: 0 auto; display: grid; gap: 1.5rem; }
header, section { background: #fff; border: 2px solid #1e6b3a; border-radius: 1.25rem; padding: 1.5rem; box-shadow: 0 .75rem 2.5rem #10442a1a; }
header { border-top: .5rem solid #b3121f; }
h1 { margin: .25rem 0 .5rem; color: #10442a; font-size: clamp(1.8rem, 6vw, 2.4rem); }
h2 { margin: 0 0 1rem; color: #10442a; font-size: 1.25rem; }
h3 { margin: 1.25rem 0 .5rem; font-size: 1rem; }
p { line-height: 1.5; margin: .25rem 0; }
.eyebrow { color: #b3121f; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; font-size: .8rem; }
.note { margin-top: .75rem; padding: .75rem 1rem; background: #fff8e1; border-left: .35rem solid #f2c14e; border-radius: .5rem; }
.totals { display: grid; grid-template-columns: repeat(auto-fit, minmax(10rem, 1fr)); gap: 1rem; margin: 0; }
.totals div { background: #f3f8f4; border-radius: .9rem; padding: 1rem; }
.totals dt { font-size: .9rem; color: #4d5b52; }
.totals dd { margin: .25rem 0 0; font-size: 2.2rem; font-weight: 800; color: #10442a; font-variant-numeric: tabular-nums; }
table { width: 100%; border-collapse: collapse; }
th, td { text-align: left; padding: .55rem .5rem; border-bottom: 1px solid #dbe4dd; vertical-align: top; }
th { font-size: .85rem; color: #4d5b52; }
.num { text-align: right; font-variant-numeric: tabular-nums; }
td.comment { white-space: pre-wrap; overflow-wrap: anywhere; }
td.time { white-space: nowrap; color: #4d5b52; font-size: .9rem; }
.answer-yes { color: #1e6b3a; font-weight: 700; }
.answer-no { color: #7d0b14; font-weight: 700; }
footer { display: flex; gap: 1rem; align-items: center; justify-content: center; }
button { padding: .6rem 1rem; border: 0; border-radius: .7rem; background: #b3121f; color: #fff; font: inherit; font-weight: 700; cursor: pointer; }
button:disabled { opacity: .55; cursor: wait; }
button:focus-visible, a:focus-visible { outline: 3px solid #c9952a; outline-offset: 3px; }
a { color: #1e6b3a; }
#status.error { color: #7d0b14; font-weight: 700; }`;

// Renders everything with textContent: comments are shown as plain text, never HTML.
export const dashboardClient = `const $ = (selector) => document.querySelector(selector);
const refresh = $('#refresh');
const status = $('#status');
const number = new Intl.NumberFormat('de-DE');
const time = new Intl.DateTimeFormat('de-DE', { dateStyle: 'short', timeStyle: 'short' });

function cell(text, className) {
  const td = document.createElement('td');
  td.textContent = text;
  if (className) td.className = className;
  return td;
}
function rows(body, items, toCells, emptyText, columns) {
  if (!items.length) {
    const td = cell(emptyText);
    td.colSpan = columns;
    const tr = document.createElement('tr');
    tr.append(td);
    return body.replaceChildren(tr);
  }
  body.replaceChildren(...items.map((item) => {
    const tr = document.createElement('tr');
    tr.append(...toCells(item));
    return tr;
  }));
}
async function load() {
  refresh.disabled = true;
  status.textContent = 'Wird geladen …';
  status.classList.remove('error');
  try {
    const response = await fetch('/api/learning', { cache: 'no-store', credentials: 'omit' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    $('#views').textContent = number.format(data.totals.stand_viewed);
    $('#ratings').textContent = number.format(data.totals.rating_created);
    rows($('#most-viewed'), data.mostViewed,
      (row) => [cell(row.name), cell(number.format(row.views), 'num')], 'Noch keine Standaufrufe.', 2);
    const feedback = data.feedback;
    $('#feedback-section').hidden = !feedback;
    if (feedback) {
      $('#yes').textContent = number.format(feedback.totals.yes);
      $('#no').textContent = number.format(feedback.totals.no);
      rows($('#comments'), feedback.comments, (c) => [
        cell(time.format(new Date(c.createdAt)), 'time'),
        cell(c.answer === 'yes' ? 'Ja' : 'Nein', 'answer-' + c.answer),
        cell(c.text, 'comment'),
      ], 'Noch keine Kommentare.', 3);
    }
    status.textContent = 'Stand: ' + time.format(new Date());
  } catch {
    status.textContent = 'Das Dashboard konnte nicht geladen werden. Bitte erneut versuchen.';
    status.classList.add('error');
  } finally {
    refresh.disabled = false;
  }
}
refresh.addEventListener('click', load);
load();`;
