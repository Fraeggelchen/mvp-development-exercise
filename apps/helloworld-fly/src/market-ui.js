import { marketName } from "./market.js";

const stars = [1, 2, 3, 4, 5].map((n) => `
        <input type="radio" name="score" id="score-${n}" value="${n}">
        <label for="score-${n}" title="${n} star${n === 1 ? "" : "s"}">${n} ★</label>`).join("");

export const page = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MarketBites · ${marketName}</title>
  <link rel="stylesheet" href="/market.css">
  <script src="/market.js" defer></script>
</head>
<body>
  <main>
    <header>
      <p class="eyebrow">MarketBites</p>
      <h1>${marketName}</h1>
      <p>Pick a stand, see what other visitors think and add your own rating.</p>
    </header>
    <section aria-labelledby="stands-title">
      <h2 id="stands-title">Stands</h2>
      <div id="stands" class="stands"><p>Loading stands…</p></div>
      <button type="button" id="reload" class="secondary" hidden>Try loading again</button>
    </section>
    <form id="rate" class="rate" novalidate>
      <h2>Rate a stand</h2>
      <label for="stand">Stand</label>
      <select id="stand" name="stand" required>
        <option value="">Choose a stand…</option>
      </select>
      <fieldset class="stars">
        <legend>Your overall rating</legend>${stars}
      </fieldset>
      <button type="submit" id="submit">Submit rating</button>
      <p id="status" role="status" aria-live="polite"></p>
    </form>
    <noscript>MarketBites needs JavaScript.</noscript>
    <footer><a href="/counter">Hello World counter</a></footer>
  </main>
</body>
</html>`;

export const css = `:root { font-family: system-ui, sans-serif; color: #17213a; background: #f0f3fa; }
* { box-sizing: border-box; }
body { margin: 0; padding: 1.5rem; }
main { width: min(100%, 46rem); margin: 0 auto; display: grid; gap: 1.5rem; }
header, .rate, .stand { background: white; border-radius: 1.25rem; box-shadow: 0 1rem 4rem #17213a12; padding: 1.5rem; }
h1 { margin: .25rem 0; font-size: 2.2rem; }
h2 { font-size: 1.25rem; margin: 0 0 .75rem; }
p { line-height: 1.5; margin: .25rem 0; }
.eyebrow { color: #4559a8; font-weight: 700; text-transform: uppercase; letter-spacing: .1em; font-size: .8rem; }
.stands { display: grid; gap: 1rem; grid-template-columns: repeat(auto-fill, minmax(17rem, 1fr)); }
.stand { display: flex; flex-direction: column; gap: .35rem; }
.stand h3 { margin: 0; font-size: 1.1rem; }
.meta { color: #566078; font-size: .85rem; }
.badge { display: inline-block; padding: .1rem .55rem; border-radius: 1rem; background: #eef0fa; color: #334dc5; font-weight: 700; font-size: .75rem; margin-right: .4rem; }
.summary { font-weight: 700; margin-top: auto; padding-top: .5rem; }
.summary.empty { color: #566078; font-weight: 400; font-style: italic; }
.rate { display: grid; gap: .75rem; }
label[for="stand"], legend { font-weight: 700; }
select { font: inherit; padding: .6rem; border-radius: .6rem; border: 1px solid #c5cbe0; background: white; }
.stars { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
.stars legend { margin-bottom: .5rem; }
.stars input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.stars label { padding: .5rem .9rem; border-radius: .6rem; border: 1px solid #c5cbe0; cursor: pointer; }
.stars input:checked + label { background: #334dc5; color: white; border-color: #334dc5; }
.stars input:focus-visible + label { outline: 3px solid #df9500; outline-offset: 2px; }
button { padding: .8rem 1rem; border: 0; border-radius: .75rem; background: #334dc5; color: white; font: inherit; font-weight: 700; cursor: pointer; }
button:disabled { opacity: .5; cursor: wait; }
button:focus-visible, select:focus-visible, a:focus-visible { outline: 3px solid #df9500; outline-offset: 3px; }
.secondary { background: #eef0fa; color: #334dc5; }
.stand .secondary { align-self: start; padding: .5rem .8rem; font-size: .9rem; }
#status { min-height: 1.5em; }
#status.error { color: #a3261b; }
footer { text-align: center; font-size: .85rem; }
a { color: #334dc5; }`;

export const client = `const list = document.querySelector('#stands');
const reload = document.querySelector('#reload');
const form = document.querySelector('#rate');
const select = form.elements.stand;
const submit = document.querySelector('#submit');
const status = document.querySelector('#status');
const categories = { food: 'Food', drinks: 'Drinks', both: 'Food & drinks' };
const summaries = new Map();
// Kept across failed attempts so a retry of the same rating reuses its submission ID.
let pending = null;

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}
function setStatus(text, isError = false) {
  status.textContent = text;
  status.classList.toggle('error', isError);
}
function showSummary(stand) {
  const node = summaries.get(stand.id);
  if (!node) return;
  const empty = stand.ratingCount === 0;
  node.classList.toggle('empty', empty);
  node.textContent = empty ? 'No ratings yet'
    : '★ ' + stand.average.toFixed(1) + ' average · ' + stand.ratingCount + ' rating' + (stand.ratingCount === 1 ? '' : 's');
}
function card(stand) {
  const article = el('article', 'stand');
  article.append(el('h3', '', stand.name));
  const meta = el('p', 'meta');
  meta.append(el('span', 'badge', categories[stand.category] || stand.category), stand.location);
  const summary = el('p', 'summary');
  summaries.set(stand.id, summary);
  const choose = el('button', 'secondary', 'Rate this stand');
  choose.type = 'button';
  choose.addEventListener('click', () => {
    select.value = stand.id;
    form.scrollIntoView({ behavior: 'smooth' });
    form.querySelector('input[name=score]').focus({ preventScroll: true });
  });
  article.append(meta, el('p', '', stand.description), summary, choose);
  showSummary(stand);
  return article;
}
async function load() {
  reload.hidden = true;
  try {
    const response = await fetch('/api/stands', { cache: 'no-store', credentials: 'omit' });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error);
    summaries.clear();
    list.replaceChildren(...data.stands.map(card));
    const chosen = select.value;
    select.replaceChildren(select.options[0], ...data.stands.map((s) => new Option(s.name, s.id)));
    select.value = chosen;
  } catch {
    list.replaceChildren(el('p', '', 'Could not load the stands.'));
    reload.hidden = false;
  }
}
form.addEventListener('submit', async (event) => {
  event.preventDefault();
  const standId = select.value;
  const score = Number(form.elements.score.value);
  if (!standId || !score) return setStatus('Choose a stand and a star rating first.', true);
  if (!pending || pending.standId !== standId || pending.score !== score) {
    pending = { standId, score, submissionId: crypto.randomUUID() };
  }
  submit.disabled = true;
  setStatus('Sending…');
  try {
    const response = await fetch('/api/stands/' + encodeURIComponent(standId) + '/ratings', {
      method: 'POST', cache: 'no-store', credentials: 'omit',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ score, submissionId: pending.submissionId }),
    });
    const data = await response.json().catch(() => ({}));
    if (response.status === 429 || response.status >= 500) throw new Error(data.error);
    pending = null;
    if (!response.ok) return setStatus(data.error || 'The rating was rejected.', true);
    showSummary(data.stand);
    form.elements.score.forEach((input) => { input.checked = false; });
    setStatus('Thanks! Your rating for ' + data.stand.name + ' is saved.');
  } catch {
    setStatus('Could not confirm your rating. Press Submit again to retry; it will not be counted twice.', true);
  } finally {
    submit.disabled = false;
  }
});
reload.addEventListener('click', load);
load();`;
