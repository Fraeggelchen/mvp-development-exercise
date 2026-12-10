import { StandMap, navigationUrl } from "./stand-map";
import type { ComponentChildren } from "preact";
import { useEffect, useRef, useState } from "preact/hooks";

type Stats = {
  count: number;
  wine: number | null;
  atmosphere: number | null;
  /** Median reported price per portion or drink in euro cents. */
  price: number | null;
  priceCount: number;
};
type Vote = { wine: number; atmosphere: number; price: number | null };
export type Stand = {
  coordinates: { latitude: number; longitude: number; approximate: boolean } | null;
  id: string;
  name: string;
  area: string;
  standNumber: string;
  thumbnail: string | null;
  imageCount: number;
  stats: Stats;
};
type Detail = Stand & {
  offer: string;
  images: { url: string; alt: string; caption: string | null }[];
  sourceUrl: string;
  website: { url: string; text: string } | null;
};
type Tab = "discover" | "ranking" | "favorites" | "map";
type IconName =
  | "heart"
  | "star"
  | "search"
  | "close"
  | "arrow"
  | "pin"
  | "cup"
  | "spark"
  | "shuffle"
  | "chevron"
  | "check"
  | "info"
  | "image";
function Icon({
  name,
  filled = false,
  className = "",
}: {
  name: IconName;
  filled?: boolean;
  className?: string;
}) {
  const paths: Record<IconName, string> = {
    heart:
      "M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z",
    star: "m12 2 3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21 7 14.2 2 9.3l6.9-1L12 2Z",
    search: "M21 21l-5.2-5.2M18 10.5a7.5 7.5 0 1 1-15 0 7.5 7.5 0 0 1 15 0Z",
    close: "m6 6 12 12M6 18 18 6",
    arrow: "M5 12h14m-6-6 6 6-6 6",
    pin: "M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0ZM15 10a3 3 0 1 1-6 0 3 3 0 0 1 6 0Z",
    cup: "M4 8h13v9a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8Zm13 1h2a3 3 0 0 1 0 6h-2M7 2v2m4-3v3m4-2v2",
    spark: "m12 2 2.5 7.5L22 12l-7.5 2.5L12 22l-2.5-7.5L2 12l7.5-2.5L12 2Z",
    shuffle:
      "M3 5h3c5 0 7 14 12 14h3m-4-4 4 4-4 4M3 19h3c2 0 3-2 5-5m2-4c2-3 3-5 5-5h3m-4-4 4 4-4 4",
    chevron: "m9 5 7 7-7 7",
    check: "m5 12 4 4L19 6",
    info: "M12 11v6m0-10v.1M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0Z",
    image: "M3 3h18v18H3V3Zm0 14 6-6 5 5 3-3 4 4M16 7h.01",
  };
  return (
    <svg
      class={`icon ${className}`}
      viewBox="0 0 24 24"
      fill={filled ? "currentColor" : "none"}
      stroke="currentColor"
      stroke-width="1.7"
      stroke-linecap="round"
      stroke-linejoin="round"
      aria-hidden="true"
    >
      <path d={paths[name]} />
    </svg>
  );
}
async function api<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: { "Content-Type": "application/json", ...options?.headers },
  });
  const body = await response.json();
  if (!response.ok)
    throw new Error(
      body.error || "Verbindung unterbrochen. Bitte versuch es erneut.",
    );
  return body;
}
const score = (value: number | null) =>
  value === null
    ? "–"
    : value.toLocaleString("de-DE", {
        minimumFractionDigits: 1,
        maximumFractionDigits: 1,
      });
const euro = (cents: number) =>
  (cents / 100).toLocaleString("de-DE", {
    style: "currency",
    currency: "EUR",
  });
/** Parses "4,50", "4.5" or "4" into cents; null when empty, NaN when invalid. */
function parsePrice(text: string): number | null {
  const value = text.trim().replace(/\s*€$/, "");
  if (!value) return null;
  if (!/^\d{1,2}([.,]\d{1,2})?$/.test(value)) return NaN;
  const cents = Math.round(Number(value.replace(",", ".")) * 100);
  return cents >= 100 && cents <= 1500 ? cents : NaN;
}
function PriceTag({ stats }: { stats: Stats }) {
  if (stats.price === null) return null;
  return (
    <p class="price-tag">
      <Icon name="cup" />
      <span>
        Preis <strong>{euro(stats.price)}</strong>
        {stats.priceCount === 1 ? " · 1 Angabe" : ` · ${stats.priceCount} Angaben`}
      </span>
    </p>
  );
}
function loadFavorites(): string[] {
  try {
    const data = JSON.parse(localStorage.getItem("bg:favorites") || "[]");
    return Array.isArray(data) ? data.filter((x) => typeof x === "string") : [];
  } catch {
    return [];
  }
}
function Score({ stats, large = false }: { stats: Stats; large?: boolean }) {
  return (
    <div class={`scores ${large ? "scores-large" : ""}`}>
      <div>
        <span class="score-label">
          <Icon name="cup" /> Geschmack
        </span>
        <strong>
          {score(stats.wine)}
          <Icon name="star" filled />
        </strong>
      </div>
      <div>
        <span class="score-label">
          <Icon name="spark" /> Atmosphäre
        </span>
        <strong>
          {score(stats.atmosphere)}
          <Icon name="star" filled />
        </strong>
      </div>
    </div>
  );
}
function CoverPhoto({ stand }: { stand: Stand }) {
  return (
    <span class="cover-photo">
      <img
        src={stand.thumbnail || "/assets/stand-placeholder.svg"}
        alt={stand.thumbnail ? `Foto von ${stand.name}` : `Bild folgt: ${stand.name}`}
        onError={(event) => {
          const image = event.currentTarget;
          if (image.getAttribute("src") !== "/assets/stand-placeholder.svg")
            image.src = "/assets/stand-placeholder.svg";
        }}
        width="480"
        height="320"
        loading="lazy"
        decoding="async"
      />
    </span>
  );
}
function WinterArt() {
  return (
    <svg class="winter-art" viewBox="0 0 640 430" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x2="0" y2="1">
          <stop stop-color="#ed8db2" />
          <stop offset="1" stop-color="#73476d" />
        </linearGradient>
        <linearGradient id="mug" x2="1" y2="1">
          <stop stop-color="#ec839c" />
          <stop offset=".5" stop-color="#bd3a72" />
          <stop offset="1" stop-color="#842e58" />
        </linearGradient>
        <linearGradient id="night" x2="0" y2="1">
          <stop stop-color="#543051" />
          <stop offset="1" stop-color="#21172b" />
        </linearGradient>
      </defs>
      <circle cx="400" cy="180" r="160" fill="url(#sky)" />
      <circle cx="471" cy="91" r="29" fill="#ffe6aa" />
      <g fill="#512e54">
        <path d="M243 277V170h24v-29l13-25 13 25v29h22v-56h13V77l8-34 8 34v37h13v56h20v-29l13-25 13 25v29h24v107Z" />
        <path d="M215 267v-63h-38v63h-28v-84l-25-22-24 22v84Z" />
      </g>
      <g fill="#f3c377">
        <path d="M273 191h8v17h-8zm20 0h8v17h-8zm32-42h7v20h-7zm15 0h7v20h-7zm48 42h8v17h-8z" />
      </g>
      <path
        d="M0 320 100 275l108 42 115-42 107 21 104-35 106 50v119H0Z"
        fill="url(#night)"
      />
      <path d="m45 327 88-66 88 66Z" fill="#c66982" />
      <path d="M62 327h141v67H62z" fill="#4d2747" />
      <path d="M76 338h113v38H76z" fill="#edbc79" />
      <path
        d="M45 326q88 25 176 0"
        fill="none"
        stroke="#ffdda1"
        stroke-width="3"
      />
      <g fill="#fff0b5">
        <circle cx="54" cy="330" r="4" />
        <circle cx="83" cy="337" r="4" />
        <circle cx="115" cy="341" r="4" />
        <circle cx="147" cy="341" r="4" />
        <circle cx="178" cy="337" r="4" />
        <circle cx="209" cy="330" r="4" />
      </g>
      <g transform="rotate(-12 435 300)">
        <path
          d="M491 254h24c59 0 59 84 0 84h-24"
          fill="none"
          stroke="#ed9cb5"
          stroke-width="23"
        />
        <path
          d="M329 224h170v116c0 38-27 58-85 58s-85-20-85-58Z"
          fill="url(#mug)"
          stroke="#f7afbd"
          stroke-width="3"
        />
        <ellipse cx="414" cy="224" rx="85" ry="23" fill="#f1b38e" />
        <ellipse cx="414" cy="224" rx="72" ry="16" fill="#53243e" />
        <path
          d="m414 265 8 23 24 1-19 15 7 23-20-14-20 14 7-23-19-15 24-1Z"
          fill="#ffdfa0"
        />
        <path
          d="M354 263v69"
          stroke="#f7b4bc"
          stroke-width="7"
          stroke-linecap="round"
          opacity=".6"
        />
      </g>
      <g
        fill="none"
        stroke="#fce3c3"
        stroke-width="5"
        stroke-linecap="round"
        opacity=".65"
      >
        <path d="M380 181c-25-28 21-40-2-73" />
        <path d="M419 168c-22-27 18-37 4-65" />
        <path d="M456 176c-19-23 18-37 8-56" />
      </g>
      <g fill="#ffe8b2">
        <path d="m162 101 4 11 11 4-11 4-4 11-4-11-11-4 11-4Z" />
        <path d="m542 179 4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" />
        <circle cx="223" cy="82" r="3" />
        <circle cx="514" cy="50" r="3" />
        <circle cx="573" cy="245" r="3" />
        <circle cx="192" cy="219" r="3" />
        <circle cx="298" cy="64" r="2" />
      </g>
      <path
        d="M238 400q143-37 315-2"
        fill="none"
        stroke="#ed9d9f"
        stroke-width="2"
        opacity=".4"
      />
    </svg>
  );
}

function useModal(onClose: () => void) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = ref.current!;
    const previous = document.activeElement as HTMLElement | null;
    const alreadyLocked = document.body.classList.contains("modal-open");
    document.body.classList.add("modal-open");
    element.showModal();
    const cancel = (event: Event) => {
      event.preventDefault();
      onClose();
    };
    element.addEventListener("cancel", cancel);
    return () => {
      element.removeEventListener("cancel", cancel);
      element.close();
      if (!alreadyLocked) document.body.classList.remove("modal-open");
      previous?.focus();
    };
  }, []);
  return ref;
}
function StarInput({
  title,
  hint,
  name,
  value,
  onChange,
}: {
  title: string;
  hint: string;
  name: string;
  value: number;
  onChange: (n: number) => void;
}) {
  const labels = [
    "Gar nicht meins",
    "Geht so",
    "Ganz gut",
    "Richtig gut",
    "Absoluter Liebling",
  ];
  return (
    <fieldset class="star-field">
      <legend>{title}</legend>
      <p>{hint}</p>
      <div class="star-options">
        {[1, 2, 3, 4, 5].map((n) => (
          <label class={n <= value ? "selected" : ""} key={n}>
            <input
              type="radio"
              name={name}
              value={n}
              checked={value === n}
              onChange={() => onChange(n)}
              aria-label={`${n} ${n === 1 ? "Stern" : "Sterne"} – ${title}`}
            />
            <Icon name="star" filled={n <= value} />
            <span class="sr-only">{n}</span>
          </label>
        ))}
      </div>
      <div class="star-hint" aria-live="polite">
        {value ? labels[value - 1] : "Tippe auf die Sterne"}
      </div>
    </fieldset>
  );
}
function RatingModal({
  stand,
  previous,
  onClose,
  onSaved,
}: {
  stand: Stand;
  previous?: Vote;
  onClose: () => void;
  onSaved: (stats: Stats, vote: Vote) => void;
}) {
  const ref = useModal(onClose);
  const [requestId] = useState(() => crypto.randomUUID());
  const [wine, setWine] = useState(previous?.wine || 0),
    [atmosphere, setAtmosphere] = useState(previous?.atmosphere || 0);
  const [priceText, setPriceText] = useState(
    previous?.price
      ? (previous.price / 100).toLocaleString("de-DE", {
          minimumFractionDigits: 2,
          maximumFractionDigits: 2,
          useGrouping: false,
        })
      : "",
  );
  const price = parsePrice(priceText),
    priceInvalid = Number.isNaN(price);
  const [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function submit(event: Event) {
    event.preventDefault();
    if (!wine || !atmosphere || priceInvalid || busy) return;
    setBusy(true);
    setError("");
    try {
      const result = await api<{ stats: Stats; vote: Vote }>("/api/votes", {
        method: "POST",
        body: JSON.stringify({ standId: stand.id, wine, atmosphere, price, requestId }),
      });
      onSaved(result.stats, result.vote);
      onClose();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <dialog
      ref={ref}
      class="rating-dialog"
      aria-labelledby="rating-title"
      onClick={(e) => {
        if (e.target === ref.current && !busy) onClose();
      }}
    >
      <div class="rating-inner">
        <button
          class="icon-button modal-close"
          aria-label="Bewertung schließen"
          onClick={onClose}
        >
          <Icon name="close" />
        </button>
        <form onSubmit={submit}>
          <h2 id="rating-title">Wie war’s?</h2>
          <p class="rating-stand">{stand.name}</p>
          <StarInput
            title="Geschmack"
            hint="Wie schmecken Essen oder Getränke?"
            name="wine"
            value={wine}
            onChange={setWine}
          />
          <StarInput
            title="Atmosphäre"
            hint="Nur kurz aufwärmen oder den ganzen Abend bleiben?"
            name="atmosphere"
            value={atmosphere}
            onChange={setAtmosphere}
          />
          <div class="price-field">
            <label for="price-input">
              Preis pro Portion / Getränk <span>optional</span>
            </label>
            <p id="price-hint">Was kostet eine Portion oder ein Getränk? Ohne Pfand.</p>
            <div class="price-input">
              <input
                id="price-input"
                name="price"
                type="text"
                inputMode="decimal"
                autocomplete="off"
                placeholder="z. B. 4,50"
                maxLength={6}
                value={priceText}
                aria-describedby="price-hint"
                aria-invalid={priceInvalid}
                onInput={(e) =>
                  setPriceText((e.target as HTMLInputElement).value)
                }
              />
              <span aria-hidden="true">€</span>
            </div>
            {priceInvalid && (
              <p class="price-error" role="alert">
                Bitte gib einen Preis zwischen 1 € und 15 € an, z. B. 4,50.
              </p>
            )}
          </div>
          {error && (
            <p class="error" role="alert">
              {error}
            </p>
          )}
          <button
            class="button primary full"
            type="submit"
            disabled={!wine || !atmosphere || priceInvalid || busy}
          >
            {busy
              ? "Wird gespeichert …"
              : previous
                ? "Bewertung aktualisieren"
                : "Bewertung abgeben"}
            <Icon name="arrow" />
          </button>
          <p class="small-note">
            Eine Bewertung pro Stand. Jederzeit änderbar.
          </p>
        </form>
      </div>
    </dialog>
  );
}
function InfoModal({ onClose }: { onClose: () => void }) {
  const ref = useModal(onClose);
  return (
    <dialog class="info-dialog" ref={ref} aria-labelledby="info-title">
      <button
        class="icon-button modal-close"
        aria-label="Hinweise schließen"
        onClick={onClose}
      >
        <Icon name="close" />
      </button>
      <h2 id="info-title">Über die App & Datenschutz</h2>
      <p>
        Gebaut mit{" "}
        <a href="https://applet.one" target="_blank" rel="noopener noreferrer">
          applet.one
        </a>
        . Melde dich an und baue Apps wie diese kostenlos!
      </p>
      <h3>Bewertungen & Fairness</h3>
      <p>
        Geschmack und Atmosphäre werden getrennt bewertet. Neue Bewertungen
        ersetzen deine bisherige Bewertung am selben Stand. Die Bestenliste
        startet ab 3 Bewertungen pro Stand. Auch dann sind die Ergebnisse
        natürlich subjektiv.
      </p>
      <h3>Deine Daten</h3>
      <p>
        Deine Merkliste bleibt auf diesem Gerät. Erst beim Bewerten setzen wir
        eine zufällige Browserkennung, mit der du deine Bewertungen ändern
        kannst. Bewertungen werden nach 365 Tagen seit der letzten Änderung
        gelöscht.
      </p>
      <p>
        Die App läuft über Tavons eigenes Cloudflare-Konto. Für den Betrieb und
        den Schutz vor Spam werden technische Daten verarbeitet. Bewertungen
        sind pseudonym, nicht vollständig anonym. Kein Analyse-Tracking. Die Karte
        lädt OpenStreetMap-Kacheln und fragt nach deinem Standort; dieser bleibt
        in deinem Browser. Navigation öffnet Google Maps.
      </p>
      <p>
        <a href="/datenschutz">Vollständige Datenschutzerklärung</a>
        {" · "}
        <a href="/impressum">Impressum</a>
      </p>
      <h3>Über die Stände</h3>
      <p>
        Standdaten stammen vom{" "}
        <a
          href="https://bonnerweihnachtsmarkt.de/haendlersuche/?cn-s=&cn-cat=6"
          target="_blank"
          rel="noopener noreferrer"
        >
          Bonner Weihnachtsmarkt
        </a>
        . Angebote und Jahresangaben sind unverbindlich und können sich ändern.
        Diese App ist ein unabhängiges Projekt, kein offizielles Angebot des
        Veranstalters.
      </p>
      <p class="small-note">
        Bitte verantwortungsvoll genießen. Auch alkoholfreie Angebote entdecken!
        <br />
        <a href="/licenses.txt" target="_blank" rel="noopener noreferrer">
          Open-Source-Lizenzen
        </a>
      </p>
      <button class="button primary full" onClick={onClose}>
        Alles klar <Icon name="check" />
      </button>
    </dialog>
  );
}
function Details({
  id,
  stats,
  favorite,
  vote,
  onClose,
  onFavorite,
  onRate,
  onStandViewed,
}: {
  id: string;
  stats?: Stats;
  favorite: boolean;
  vote?: Vote;
  onClose: () => void;
  onFavorite: () => void;
  onRate: (stand: Stand) => void;
  onStandViewed?: (id: string) => void;
}) {
  const [detail, setDetail] = useState<Detail | null>(null),
    [error, setError] = useState(""),
    [active, setActive] = useState(0),
    [retry, setRetry] = useState(0);
  const gallery = useRef<HTMLDivElement>(null);
  const viewed = useRef(false);
  // Runs after the details have rendered, never merely on a resource fetch.
  useEffect(() => {
    if (detail && !viewed.current) {
      viewed.current = true;
      onStandViewed?.(id);
    }
  }, [detail, id, onStandViewed]);
  useEffect(() => {
    let alive = true;
    setError("");
    setDetail(null);
    setActive(0);
    api<Detail>("/api/stands/" + encodeURIComponent(id))
      .then((d) => {
        if (alive) setDetail(d);
      })
      .catch((e) => {
        if (alive) setError(e.message);
      });
    window.scrollTo({ top: 0, behavior: "instant" });
    return () => {
      alive = false;
    };
  }, [id, retry]);
  function go(index: number) {
    gallery.current?.children[index]?.scrollIntoView({
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "instant"
        : "smooth",
      block: "nearest",
      inline: "start",
    });
  }
  function scrolled() {
    const el = gallery.current;
    if (el) setActive(Math.round(el.scrollLeft / el.clientWidth));
  }
  return (
    <main class="detail-page page-width">
      <div class="detail-toolbar">
        <button class="back-button" onClick={onClose}>
          <Icon name="arrow" className="reverse" /> Alle Stände
        </button>
        <button
          class={`favorite-text ${favorite ? "is-favorite" : ""}`}
          onClick={onFavorite}
          aria-pressed={favorite}
        >
          <Icon name="heart" filled={favorite} />
          {favorite ? "Gemerkt" : "Merken"}
        </button>
      </div>
      {error ? (
        <div class="empty-state" role="alert">
          <Icon name="info" />
          <h2>Kurze Sendepause.</h2>
          <p>{error}</p>
          <button
            class="button secondary"
            onClick={() => setRetry((n) => n + 1)}
          >
            Erneut versuchen
          </button>
        </div>
      ) : !detail ? (
        <div class="loading-detail" role="status">
          Dein nächster Lieblingsstand wird geladen …
        </div>
      ) : (
        <>
          <div class="detail-layout">
            <div class="gallery-wrap">
              {detail.images.length ? (
                <>
                  <div
                    class="gallery"
                    ref={gallery}
                    onScroll={scrolled}
                    tabIndex={0}
                    aria-label={`Fotogalerie ${detail.name}, ${detail.images.length} Bilder`}
                  >
                    {detail.images.map((image, index) => (
                      <figure key={image.url} class="gallery-slide">
                        {index <= active + 1 && index >= active - 1 ? (
                          <img
                            src={image.url}
                            alt={image.alt}
                            loading={index === 0 ? "eager" : "lazy"}
                            decoding="async"
                            width="1000"
                            height="750"
                            onError={(e) => {
                              e.currentTarget.classList.add("image-error");
                            }}
                          />
                        ) : (
                          <div class="image-placeholder">
                            <Icon name="image" />
                          </div>
                        )}

                      </figure>
                    ))}
                  </div>
                  <div class="gallery-controls">
                    <span>
                      <Icon name="image" /> {active + 1} /{" "}
                      {detail.images.length}
                    </span>
                    <span class="swipe-hint">Wischen zum Entdecken</span>
                    <div>
                      <button
                        class="icon-button"
                        aria-label="Vorheriges Bild"
                        disabled={active === 0}
                        onClick={() => go(active - 1)}
                      >
                        <Icon name="chevron" className="reverse" />
                      </button>
                      <button
                        class="icon-button"
                        aria-label="Nächstes Bild"
                        disabled={active >= detail.images.length - 1}
                        onClick={() => go(active + 1)}
                      >
                        <Icon name="chevron" />
                      </button>
                    </div>
                  </div>
                </>
              ) : (
                <div class="no-photo detail-no-photo">
                  <Icon name="cup" />
                  <span>Hier zählt der erste Eindruck vor Ort.</span>
                </div>
              )}
              <div class="about-stand">
                <h2>Angebot</h2>
                <p class="offer-text">
                  {detail.offer || "Lass dich vom Angebot vor Ort überraschen."}
                </p>
                <div class="source-links">
                  {detail.website && (
                    <a
                      href={detail.website.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Webseite des Standes <Icon name="arrow" />
                    </a>
                  )}
                  <a
                    href={detail.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Zum Originaleintrag <Icon name="arrow" />
                  </a>
                </div>
                <p class="small-note">
                  Informationen & Fotos: Bonner Weihnachtsmarkt. Angaben können
                  sich ändern.
                </p>
              </div>
            </div>
            <div class="detail-info">
              <span class="location-tag">
                <Icon name="pin" /> {detail.area} · Stand {detail.standNumber}
              </span>
              <h1>{detail.name}</h1>
              {detail.coordinates ? <a class="button secondary" href={navigationUrl(detail)} target="_blank" rel="noopener noreferrer">Zu Fuß navigieren ↗</a> : <p class="small-note">Noch keine Kartenposition verfügbar.</p>}
              {detail.coordinates?.approximate && <p class="small-note">Ungefähre Standposition.</p>}
              <Score stats={stats || detail.stats} large />
              <PriceTag stats={stats || detail.stats} />
              <p class="vote-count">
                {(stats || detail.stats).count
                  ? `${(stats || detail.stats).count} ${(stats || detail.stats).count === 1 ? "Bewertung" : "Bewertungen"}`
                  : "Noch keine Bewertungen"}
                {(stats || detail.stats).count > 0 &&
                (stats || detail.stats).count < 3
                  ? " · Noch wenige Bewertungen"
                  : ""}
              </p>
              {vote && (
                <div class="your-vote">
                  <Icon name="check" />
                  <span>
                    Dein Urteil: Geschmack <strong>{vote.wine}/5</strong> ·
                    Atmosphäre <strong>{vote.atmosphere}/5</strong>
                    {vote.price !== null && (
                      <>
                        {" "}
                        · Preis <strong>{euro(vote.price)}</strong>
                      </>
                    )}
                  </span>
                </div>
              )}
              <button
                class="button primary rate-detail"
                onClick={() => onRate(detail)}
              >
                <Icon name="star" />
                {vote ? "Bewertung ändern" : "Jetzt bewerten"}
                <Icon name="arrow" />
              </button>
            </div>
          </div>
        </>
      )}
    </main>
  );
}

export function App({ onStandViewed, onRatingSaved, onStandFavorited, feedback }: {
  onStandViewed?: (id: string) => void;
  onRatingSaved?: () => void;
  onStandFavorited?: () => void;
  feedback?: ComponentChildren;
} = {}) {
  const [stands, setStands] = useState<Stand[]>([]),
    [votes, setVotes] = useState<Record<string, Vote>>({}),
    [favorites, setFavorites] = useState(loadFavorites);
  const [tab, setTab] = useState<Tab>("discover"),
    [search, setSearch] = useState(""),
    [area, setArea] = useState("all"),
    [metric, setMetric] = useState<"wine" | "atmosphere">("wine");
  const [loading, setLoading] = useState(true),
    [error, setError] = useState(""),
    [retry, setRetry] = useState(0),
    [toast, setToast] = useState("");
  const [selected, setSelected] = useState<string | null>(() =>
    new URLSearchParams(location.hash.slice(1)).get("stand"),
  );
  const [rating, setRating] = useState<Stand | null>(null),
    [info, setInfo] = useState(false);
  const rememberedScroll = useRef(0);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    setError("");
    api<{ stands: Stand[]; votes: Record<string, Vote> }>("/api/bootstrap")
      .then((data) => {
        if (alive) {
          setStands(data.stands);
          setVotes(data.votes);
        }
      })
      .catch((e) => {
        if (alive) setError(e.message);
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [retry]);
  useEffect(() => {
    const handler = () => {
      setSelected(new URLSearchParams(location.hash.slice(1)).get("stand"));
      setRating(null);
    };
    window.addEventListener("hashchange", handler);
    return () => window.removeEventListener("hashchange", handler);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 3500);
    return () => clearTimeout(t);
  }, [toast]);
  function favorite(id: string) {
    const added = !favorites.includes(id);
    const next = favorites.includes(id)
      ? favorites.filter((x) => x !== id)
      : [...favorites, id];
    setFavorites(next);
    try {
      localStorage.setItem("bg:favorites", JSON.stringify(next));
    } catch {
      setToast("Dein Browser kann die Merkliste nicht dauerhaft speichern.");
      return;
    }
    if (added) onStandFavorited?.();
  }
  function open(id: string) {
    rememberedScroll.current = window.scrollY;
    location.hash = "stand=" + encodeURIComponent(id);
  }
  function close() {
    history.replaceState(null, "", location.pathname + location.search);
    setSelected(null);
    requestAnimationFrame(() =>
      window.scrollTo({ top: rememberedScroll.current, behavior: "instant" }),
    );
  }
  function switchTab(next: Tab) {
    if (selected) close();
    setTab(next);
    setSearch("");
    setArea("all");
    requestAnimationFrame(() =>
      window.scrollTo({ top: 0, behavior: "instant" }),
    );
  }
  function save(stats: Stats, vote: Vote) {
    if (!rating) return;
    setStands((old) =>
      old.map((s) => (s.id === rating.id ? { ...s, stats } : s)),
    );
    setVotes((old) => ({ ...old, [rating.id]: vote }));
    onRatingSaved?.();
  }
  let filtered = stands.filter(
    (s) =>
      (tab !== "favorites" || favorites.includes(s.id)) &&
      (area === "all" || s.area === area) &&
      (s.name + " " + s.area + " " + s.standNumber)
        .toLocaleLowerCase("de")
        .includes(search.toLocaleLowerCase("de")),
  );
  const unranked = filtered.filter((s) => s.stats.count < 3).length;
  if (tab === "ranking")
    filtered = filtered
      .filter((s) => s.stats.count >= 3)
      .sort(
        (a, b) =>
          (b.stats[metric] || 0) - (a.stats[metric] || 0) ||
          b.stats.count - a.stats.count ||
          a.name.localeCompare(b.name, "de"),
      );
  const areas = [...new Set(stands.map((s) => s.area))];
  return (
    <>
      <header class="site-header">
        <div class="header-inner page-width">
          <a
            href="#"
            class="brand"
            onClick={(e) => {
              e.preventDefault();
              switchTab("discover");
              window.scrollTo(0, 0);
            }}
            aria-label="MarketBites – Startseite"
          >
            <span class="brand-mark">
              <Icon name="cup" />
            </span>
            <span>
              MarketBites<span class="brand-dot">.</span>
            </span>
          </a>
          <nav class="desktop-nav" aria-label="Hauptnavigation">
            <button
              class={tab === "discover" && !selected ? "active" : ""}
              onClick={() => switchTab("discover")}
            >
              Entdecken
            </button>
            <button
              class={tab === "ranking" && !selected ? "active" : ""}
              onClick={() => switchTab("ranking")}
            >
              Bestbewertet
            </button>
            <button
              class={tab === "favorites" && !selected ? "active" : ""}
              onClick={() => switchTab("favorites")}
            >
              <Icon name="heart" /> Merkliste{" "}
              {favorites.length > 0 && (
                <span class="nav-count">{favorites.length}</span>
              )}
            </button>
            <button class={tab === "map" && !selected ? "active" : ""} onClick={() => switchTab("map")}><Icon name="pin" /> Karte</button>
          </nav>
          <button
            class="icon-button info-button"
            aria-label="Über die App & Datenschutz"
            onClick={() => setInfo(true)}
          >
            <Icon name="info" />
          </button>
        </div>
      </header>
      {selected ? (
        <Details
          key={selected}
          id={selected}
          stats={stands.find((s) => s.id === selected)?.stats}
          favorite={favorites.includes(selected)}
          vote={votes[selected]}
          onClose={close}
          onFavorite={() => favorite(selected)}
          onRate={setRating}
          onStandViewed={onStandViewed}
        />
      ) : tab === "map" ? (
        loading ? <main class="page-width"><p role="status">Stände werden geladen …</p></main> : error ? <main class="page-width"><p role="alert">{error}</p><button class="button secondary" onClick={() => setRetry((n) => n + 1)}>Erneut versuchen</button></main> : <StandMap stands={stands} favorites={favorites} onFavorite={favorite} onOpen={open} />
      ) : (
        <main>
          {tab === "discover" && (
            <section class="hero page-width" aria-labelledby="hero-title">
              <div class="hero-copy">
                <h1 id="hero-title">
                  <span>Market</span>
                  <span>Bites</span>
                  <span lang="en">Food &</span>
                  <span lang="en">Drinks</span>
                </h1>
                <a
                  class="button hero-cta"
                  href="#staende"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById("staende")?.scrollIntoView({
                      behavior: matchMedia("(prefers-reduced-motion: reduce)")
                        .matches
                        ? "instant"
                        : "smooth",
                    });
                  }}
                >
                  Stände entdecken <Icon name="arrow" />
                </a>
              </div>
              <div class="hero-art">
                <WinterArt />
              </div>
            </section>
          )}
          <section
            id="staende"
            class={`stand-section page-width ${tab !== "discover" ? "stand-section-top" : ""}`}
            aria-labelledby="list-title"
          >
            <div class="section-heading">
              <div>
                <h2 id="list-title">
                  {tab === "favorites"
                    ? "Merkliste"
                    : tab === "ranking"
                      ? "Bestbewertet"
                      : "Die Marktstände"}
                </h2>
                {tab === "ranking" && <p>Ab 3 Bewertungen.</p>}
              </div>
              {tab === "discover" && (
                <button
                  class="surprise-button"
                  aria-label="Überrasch mich"
                  disabled={!stands.length}
                  onClick={() =>
                    open(stands[Math.floor(Math.random() * stands.length)].id)
                  }
                >
                  <Icon name="shuffle" />
                  <span>Überrasch mich</span>
                </button>
              )}
            </div>
            {tab === "ranking" && (
              <div
                class="ranking-switch"
                role="group"
                aria-label="Bestenliste sortieren"
              >
                <button
                  aria-pressed={metric === "wine"}
                  onClick={() => setMetric("wine")}
                >
                  <Icon name="cup" />
                  Geschmack
                </button>
                <button
                  aria-pressed={metric === "atmosphere"}
                  onClick={() => setMetric("atmosphere")}
                >
                  <Icon name="spark" />
                  Atmosphäre
                </button>
              </div>
            )}
            <div class="filters">
              <label class="search-field">
                <Icon name="search" />
                <input
                  type="search"
                  placeholder="Stand oder Platz suchen …"
                  value={search}
                  onInput={(e) => setSearch(e.currentTarget.value)}
                  aria-label="Stand oder Platz suchen"
                />
              </label>
              <label class="area-field">
                <Icon name="pin" />
                <span class="sr-only">Nach Platz filtern</span>
                <select
                  value={area}
                  onChange={(e) => setArea(e.currentTarget.value)}
                >
                  <option value="all">Alle Plätze</option>
                  {areas.map((a) => (
                    <option key={a} value={a}>
                      {a}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div class="list-meta">
              <span>
                {loading
                  ? "Lädt …"
                  : `${filtered.length} ${filtered.length === 1 ? "Stand" : "Stände"}`}
              </span>
            </div>
            {loading ? (
              <div
                class="stand-grid"
                role="status"
                aria-label="Stände werden geladen"
              >
                {[1, 2, 3].map((n) => (
                  <div key={n} class="skeleton-card">
                    <div />
                    <span />
                    <span />
                  </div>
                ))}
              </div>
            ) : error ? (
              <div class="empty-state" role="alert">
                <Icon name="info" />
                <h3>Kurze Sendepause.</h3>
                <p>{error}</p>
                <button
                  class="button secondary"
                  onClick={() => setRetry((n) => n + 1)}
                >
                  Erneut versuchen
                </button>
              </div>
            ) : filtered.length === 0 ? (
              <div class="empty-state">
                <Icon
                  name={
                    tab === "favorites"
                      ? "heart"
                      : tab === "ranking"
                        ? "star"
                        : "search"
                  }
                />
                <h3>
                  {tab === "favorites" && !favorites.length
                    ? "Hier ist noch Platz für Vorfreude."
                    : tab === "ranking" && !search && area === "all"
                      ? "Die ersten Sterne fehlen noch."
                      : "Hier glüht gerade nichts."}
                </h3>
                <p>
                  {tab === "favorites" && !favorites.length
                    ? "Tippe auf das Herz an einem Stand. Deine Lieblinge warten dann hier auf dich."
                    : tab === "ranking"
                      ? "Damit eine einzelne Bewertung nicht alles entscheidet: Ein Stand braucht mindestens 3 Bewertungen für die Bestenliste."
                      : "Versuch einen anderen Suchbegriff oder einen anderen Platz."}
                </p>
                <button
                  class="button secondary"
                  onClick={() => {
                    setSearch("");
                    setArea("all");
                    if (tab !== "discover") switchTab("discover");
                  }}
                >
                  Alle Stände entdecken <Icon name="arrow" />
                </button>
              </div>
            ) : (
              <div class="stand-grid">
                {filtered.map((s, index) => (
                  <article class="stand-card" key={s.id}>
                    <div class="card-photo">
                      <button
                        class="photo-link"
                        onClick={() => open(s.id)}
                        aria-label={`${s.name} ansehen`}
                      >
                        <CoverPhoto stand={s} />
                      </button>
                      <span class="photo-location">
                        <Icon name="pin" />
                        {s.area}
                      </span>
                      <button
                        class={`heart-button ${favorites.includes(s.id) ? "is-favorite" : ""}`}
                        aria-label={`${s.name} ${favorites.includes(s.id) ? "aus Merkliste entfernen" : "merken"}`}
                        aria-pressed={favorites.includes(s.id)}
                        onClick={() => favorite(s.id)}
                      >
                        <Icon name="heart" filled={favorites.includes(s.id)} />
                      </button>
                      {tab === "ranking" && (
                        <span class="rank-badge">#{index + 1}</span>
                      )}
                      {votes[s.id] && (
                        <span class="rated-badge">
                          <Icon name="check" /> Von dir bewertet
                        </span>
                      )}
                    </div>
                    <div class="card-body">
                      <span class="stand-number">STAND {s.standNumber}</span>
                      <h3>
                        <button onClick={() => open(s.id)}>{s.name}</button>
                      </h3>
                      <Score stats={s.stats} />
                      <PriceTag stats={s.stats} />
                      <div class="card-bottom">
                        <span>
                          {s.stats.count
                            ? `${s.stats.count} ${s.stats.count === 1 ? "Bewertung" : "Bewertungen"}${s.stats.count < 3 ? " · Erste Stimmen" : ""}`
                            : "Sei die erste Stimme"}
                        </span>
                        <button onClick={() => setRating(s)}>
                          {votes[s.id] ? "Ändern" : "Bewerten"}
                          <Icon name="arrow" />
                        </button>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
            {tab === "ranking" && unranked > 0 && (
              <p class="ranking-note">
                {unranked} weitere{" "}
                {unranked === 1 ? "Stand wartet" : "Stände warten"} noch auf
                genügend Bewertungen.
              </p>
            )}
          </section>
        </main>
      )}
      {feedback}
      <footer class="site-footer page-width">
        <span>
          MarketBites<span class="brand-dot">.</span>
        </span>
        <div class="footer-links">
          <a href="/impressum">Impressum</a>
          <a href="/datenschutz">Datenschutz</a>
          <button onClick={() => setInfo(true)}>
            Über die App & Datenschutz <Icon name="arrow" />
          </button>
        </div>
      </footer>
      <nav class="mobile-nav" aria-label="Mobile Navigation">
        <button
          class={tab === "discover" && !selected ? "active" : ""}
          onClick={() => switchTab("discover")}
        >
          <Icon name="cup" />
          <span>Entdecken</span>
        </button>
        <button
          class={tab === "ranking" && !selected ? "active" : ""}
          onClick={() => switchTab("ranking")}
        >
          <Icon name="star" />
          <span>Bestbewertet</span>
        </button>
        <button
          class={tab === "favorites" && !selected ? "active" : ""}
          onClick={() => switchTab("favorites")}
        >
          <span class="nav-heart">
            <Icon name="heart" filled={tab === "favorites"} />
            {favorites.length > 0 && <span>{favorites.length}</span>}
          </span>
          <span>Merkliste</span>
        </button>
        <button class={tab === "map" && !selected ? "active" : ""} onClick={() => switchTab("map")}><Icon name="pin" /><span>Karte</span></button>
      </nav>
      {rating && (
        <RatingModal
          stand={rating}
          previous={votes[rating.id]}
          onClose={() => setRating(null)}
          onSaved={save}
        />
      )}
      {info && <InfoModal onClose={() => setInfo(false)} />}
      {toast && (
        <div class="toast" role="status">
          {toast}
        </div>
      )}
    </>
  );
}
