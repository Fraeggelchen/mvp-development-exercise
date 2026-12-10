import { marketName } from "./market.js";

const stars = [1, 2, 3, 4, 5].map((n) => `
        <input type="radio" name="score" id="score-${n}" value="${n}">
        <label for="score-${n}" title="${n} star${n === 1 ? "" : "s"}">${n} ★</label>`).join("");

export const renderPage = (slot = "") => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>MarketBites · ${marketName}</title>
  <link rel="stylesheet" href="/market.css">
  <script src="/market.js" defer></script>
</head>
<body>
  <div class="sky" aria-hidden="true"></div>
  <main>
    <header class="hero" lang="de">
      <img src="/images/weihnachtsmarkt.webp"
        srcset="/images/weihnachtsmarkt-800.webp 800w, /images/weihnachtsmarkt.webp 1600w"
        sizes="(min-width: 60rem) 60rem, 100vw" width="1600" height="900" fetchpriority="high"
        alt="Verschneiter Weihnachtsmarkt in einer Fachwerk-Altstadt am Abend: beleuchtete Holzbuden mit Lichterketten und Kränzen, in der Mitte ein großer geschmückter Weihnachtsbaum, davor der Weihnachtsmann mit vielen Elfen.">
      <div class="hero-text">
        <p class="eyebrow">MarketBites · Weihnachtsedition</p>
        <h1>${marketName}</h1>
        <p>Entdecke die Stände, sieh dir an, wie andere Besucher sie bewerten, und vergib deine eigenen Sterne.</p>
      </div>
    </header>
    <section aria-labelledby="stands-title">
      <h2 id="stands-title">Stands</h2>
      <div id="stands" class="stands"><p>Loading stands…</p></div>
      <button type="button" id="reload" class="secondary" hidden>Try loading again</button>
    </section>
    <form id="rate" class="rate" novalidate>
      <h2>Rate a stand</h2>
      <label for="stand">Stand</label>
      <select id="stand" name="stand" required aria-describedby="stand-details">
        <option value="">Choose a stand…</option>
      </select>
      <p id="stand-details" class="details"></p>
      <fieldset class="stars">
        <legend>Your overall rating</legend>${stars}
      </fieldset>
      <button type="submit" id="submit">Submit rating</button>
      <p id="status" role="status" aria-live="polite"></p>
    </form>
    <noscript>MarketBites needs JavaScript.</noscript>
    <footer><a href="/counter">Hello World counter</a></footer>
  </main>${slot}
</body>
</html>`;

// Palette: white base, fir green, Christmas red, gold for accents and effects.
export const css = `:root {
  --white: #ffffff; --snow: #f7f9f6; --ink: #1d2a22;
  --fir: #1e6b3a; --fir-dark: #10442a; --red: #b3121f; --red-dark: #7d0b14;
  --gold: #f2c14e; --gold-deep: #c9952a; --muted: #4d5b52;
  font-family: system-ui, sans-serif; color: var(--ink); background: var(--white);
}
* { box-sizing: border-box; }
body { margin: 0; padding: 1.5rem; min-height: 100svh; background: var(--white); }

/* Twinkling gold stars: two fixed layers fading in and out at different speeds. */
.sky, .sky::before { position: fixed; inset: 0; pointer-events: none; z-index: 0; }
.sky {
  background-image:
    radial-gradient(3px 3px at 6% 10%, var(--gold) 50%, transparent 51%),
    radial-gradient(2px 2px at 18% 64%, var(--gold-deep) 50%, transparent 51%),
    radial-gradient(3.5px 3.5px at 33% 24%, var(--gold) 50%, transparent 51%),
    radial-gradient(2px 2px at 44% 78%, var(--gold-deep) 50%, transparent 51%),
    radial-gradient(2.5px 2.5px at 56% 88%, var(--gold) 50%, transparent 51%),
    radial-gradient(3px 3px at 70% 16%, var(--gold-deep) 50%, transparent 51%),
    radial-gradient(3.5px 3.5px at 87% 52%, var(--gold) 50%, transparent 51%),
    radial-gradient(2.5px 2.5px at 95% 86%, var(--gold) 50%, transparent 51%);
  animation: twinkle 5s ease-in-out infinite alternate;
}
.sky::before {
  content: "";
  background-image:
    radial-gradient(3px 3px at 12% 40%, var(--gold) 50%, transparent 51%),
    radial-gradient(2px 2px at 27% 92%, var(--gold-deep) 50%, transparent 51%),
    radial-gradient(3.5px 3.5px at 47% 6%, var(--gold) 50%, transparent 51%),
    radial-gradient(2.5px 2.5px at 62% 46%, var(--gold) 50%, transparent 51%),
    radial-gradient(2px 2px at 78% 74%, var(--gold-deep) 50%, transparent 51%),
    radial-gradient(3px 3px at 97% 28%, var(--gold) 50%, transparent 51%),
    radial-gradient(2.5px 2.5px at 3% 80%, var(--gold-deep) 50%, transparent 51%);
  animation: twinkle 7s ease-in-out 2.5s infinite alternate;
}
@keyframes twinkle { from { opacity: .3; } to { opacity: 1; } }
@media (prefers-reduced-motion: reduce) {
  .sky, .sky::before { animation: none; opacity: .7; }
  * { scroll-behavior: auto !important; }
}

main { position: relative; z-index: 1; width: min(100%, 60rem); margin: 0 auto; display: grid; gap: 2rem; }
.rate {
  background: var(--white); border-radius: 1.25rem; padding: 1.5rem;
  border: 2px solid var(--fir); box-shadow: 0 .75rem 2.5rem #10442a1a;
}
/* Header photo with a dark gradient so the white heading stays readable. */
.hero {
  position: relative; overflow: hidden; border-radius: 1.25rem; background: var(--fir-dark);
  min-height: clamp(17rem, 48vw, 28rem); display: grid; grid-template-columns: minmax(0, 1fr); align-items: end;
  border-bottom: .4rem solid var(--gold); box-shadow: 0 .75rem 2.5rem #10442a33;
}
.hero img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; object-position: center 40%; }
.hero::after {
  content: ""; position: absolute; inset: 0;
  background: linear-gradient(to top, #08140ee6 0%, #08140ea6 38%, #08140a33 70%, #0000 100%);
}
.hero-text { position: relative; z-index: 1; padding: 1.5rem clamp(1.25rem, 4vw, 2.5rem); text-align: center; color: var(--white); }
.hero-text p { text-shadow: 0 1px 3px #000c; max-width: 36rem; margin-inline: auto; }
.hero .eyebrow { color: var(--gold); }
h1 { margin: .25rem 0; font-size: clamp(2rem, 8vw, 3.6rem); color: var(--white); text-shadow: 0 2px 8px #000c; overflow-wrap: anywhere; }
@media (max-width: 30rem) {
  h1::before, h1::after { display: none; }
  .hero .eyebrow { letter-spacing: .05em; font-size: .7rem; }
}
h1::before, h1::after { content: "✦"; color: var(--gold-deep); font-size: .6em; vertical-align: middle; margin: 0 .5em; }
h2 { font-size: 1.3rem; margin: 0 0 .75rem; color: var(--fir-dark); }
#stands-title { text-align: center; }
p { line-height: 1.5; margin: .25rem 0; }
.eyebrow { color: var(--red); font-weight: 700; text-transform: uppercase; letter-spacing: .1em; font-size: .8rem; }

/* Stand cards as Christmas baubles: string, gold cap with loop, glossy sphere. */
.stands {
  display: grid; gap: 4rem 1.5rem; padding-top: 3rem;
  grid-template-columns: repeat(auto-fill, minmax(16.5rem, 1fr)); justify-items: center;
}
.stand {
  --ball: var(--red); --ball-dark: var(--red-dark);
  position: relative; width: min(16.5rem, 100%); aspect-ratio: 1; border-radius: 50%;
  display: flex; flex-direction: column; align-items: center; justify-content: center; gap: .3rem;
  padding: 2.4rem 2.1rem 2rem; text-align: center; color: var(--white);
  background: radial-gradient(circle at 34% 28%, #ffffff40 0, transparent 38%),
    radial-gradient(circle at 50% 45%, var(--ball) 0, var(--ball) 55%, var(--ball-dark) 100%);
  box-shadow: inset -.6rem -.9rem 1.6rem #0000002e, 0 1rem 1.8rem #10442a33;
}
.stand:nth-child(even) { --ball: var(--fir); --ball-dark: var(--fir-dark); }
/* string fading in from above */
.stand::before {
  content: ""; position: absolute; left: 50%; bottom: 100%; width: 2px; height: 2.4rem;
  translate: -50% -.7rem; background: linear-gradient(transparent, var(--gold-deep));
}
/* gold cap */
.cap {
  position: absolute; top: -.55rem; left: 50%; translate: -50% 0; width: 3rem; height: 1.25rem;
  border-radius: .3rem .3rem .2rem .2rem;
  background: linear-gradient(90deg, var(--gold-deep), #ffe9a8 40%, var(--gold) 60%, var(--gold-deep));
  box-shadow: 0 .15rem .3rem #00000033;
}
.cap::before {
  content: ""; position: absolute; left: 50%; bottom: 100%; translate: -50% .2rem;
  width: 1.1rem; height: 1.1rem; border: 3px solid var(--gold); border-radius: 50%;
}
.cap::after {
  content: ""; position: absolute; inset: auto .2rem .25rem; height: 2px; background: #ffffff70;
}
/* extra gloss highlight */
.stand::after {
  content: ""; position: absolute; top: 12%; left: 18%; width: 22%; height: 12%;
  border-radius: 50%; background: #ffffff59; rotate: -35deg; filter: blur(2px); pointer-events: none;
}
.stand img {
  width: 4.25rem; height: 4.25rem; border-radius: 50%; border: 3px solid var(--gold);
  background: var(--white); box-shadow: 0 .2rem .5rem #00000033;
}
.stand h3 { margin: .15rem 0 0; font-size: 1.08rem; line-height: 1.2; text-shadow: 0 1px 2px #00000040; }
.badge {
  display: inline-block; padding: .1rem .6rem; border-radius: 1rem;
  background: var(--white); color: var(--ink); font-weight: 700; font-size: .75rem;
}
.summary { font-weight: 700; font-size: .95rem; color: var(--white); }
.summary.empty { color: #fff3d6; font-weight: 400; font-style: italic; }
.stand .choose {
  margin-top: .2rem; padding: .45rem .9rem; font-size: .85rem;
  background: var(--gold); color: var(--ink); border: 0;
}
.stand .choose:hover { background: #ffd770; }

.rate { display: grid; gap: .75rem; width: min(100%, 38rem); margin: 0 auto; border-top: .5rem solid var(--fir); }
label[for="stand"], legend { font-weight: 700; }
select { font: inherit; padding: .6rem; border-radius: .6rem; border: 2px solid #b9c7bd; background: var(--white); color: var(--ink); }
.details { color: var(--muted); font-size: .9rem; min-height: 1.5em; }
.stars { border: 0; padding: 0; margin: 0; display: flex; flex-wrap: wrap; gap: .5rem; }
.stars legend { margin-bottom: .5rem; }
.stars input { position: absolute; opacity: 0; width: 1px; height: 1px; }
.stars label { padding: .5rem .9rem; border-radius: .6rem; border: 2px solid #b9c7bd; cursor: pointer; background: var(--white); }
.stars label:hover { border-color: var(--gold-deep); }
.stars input:checked + label { background: var(--gold); border-color: var(--gold-deep); color: var(--ink); font-weight: 700; }
.stars input:focus-visible + label { outline: 3px solid var(--red); outline-offset: 2px; }
button { padding: .8rem 1rem; border: 0; border-radius: .75rem; background: var(--red); color: var(--white); font: inherit; font-weight: 700; cursor: pointer; }
button:hover { background: var(--red-dark); }
button:disabled { opacity: .55; cursor: wait; }
button:focus-visible, select:focus-visible, a:focus-visible { outline: 3px solid var(--gold-deep); outline-offset: 3px; }
.secondary { background: var(--snow); color: var(--fir-dark); border: 2px solid var(--fir); }
#reload { display: block; margin: 1rem auto 0; }
#reload[hidden] { display: none; }
#status { min-height: 1.5em; }
#status.error { color: var(--red-dark); font-weight: 700; }
footer { text-align: center; font-size: .85rem; }
a { color: var(--fir); }
.visually-hidden { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }`;

export const client = `const list = document.querySelector('#stands');
const reload = document.querySelector('#reload');
const form = document.querySelector('#rate');
const select = form.elements.stand;
const details = document.querySelector('#stand-details');
const submit = document.querySelector('#submit');
const status = document.querySelector('#status');
const categories = { food: 'Food', drinks: 'Drinks', both: 'Food & drinks' };
const summaries = new Map();
const standsById = new Map();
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
// Integration points for optional modules: plain DOM events, ignored when nobody listens.
function signal(name, detail) {
  document.dispatchEvent(new CustomEvent('marketbites:' + name, { detail }));
}
// userAction: a visitor chose this stand (a view); false for rerenders after loading.
function showDetails(userAction = false) {
  const stand = standsById.get(select.value);
  details.textContent = stand ? stand.location + ' — ' + stand.description : '';
  if (stand && userAction) signal('stand-details-shown', { standId: stand.id });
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
  article.title = stand.location + ': ' + stand.description;
  const cap = el('span', 'cap');
  cap.setAttribute('aria-hidden', 'true');
  const img = el('img');
  img.alt = '';
  img.width = img.height = 68;
  img.addEventListener('error', () => { img.src = '/art/default.svg'; }, { once: true });
  img.src = '/art/' + encodeURIComponent(stand.id) + '.svg';
  const summary = el('p', 'summary');
  summaries.set(stand.id, summary);
  const choose = el('button', 'choose', 'Rate this stand');
  choose.type = 'button';
  choose.addEventListener('click', () => {
    select.value = stand.id;
    showDetails(true);
    form.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    form.querySelector('input[name=score]').focus({ preventScroll: true });
  });
  const extra = el('p', 'visually-hidden', stand.location + '. ' + stand.description);
  article.append(cap, img, el('h3', '', stand.name), el('span', 'badge', categories[stand.category] || stand.category),
    extra, summary, choose);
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
    standsById.clear();
    data.stands.forEach((s) => standsById.set(s.id, s));
    list.replaceChildren(...data.stands.map(card));
    const chosen = select.value;
    select.replaceChildren(select.options[0], ...data.stands.map((s) => new Option(s.name, s.id)));
    select.value = chosen;
    showDetails();
  } catch {
    list.replaceChildren(el('p', '', 'Could not load the stands.'));
    reload.hidden = false;
  }
}
select.addEventListener('change', () => showDetails(true));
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
    standsById.set(data.stand.id, data.stand);
    form.elements.score.forEach((input) => { input.checked = false; });
    setStatus('Thanks! Your rating for ' + data.stand.name + ' is saved.');
    signal('rating-saved', { standId: data.stand.id });
  } catch {
    setStatus('Could not confirm your rating. Press Submit again to retry; it will not be counted twice.', true);
  } finally {
    submit.disabled = false;
  }
});
reload.addEventListener('click', load);
load();`;
