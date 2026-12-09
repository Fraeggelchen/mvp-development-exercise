import * as L from "leaflet";
import { useEffect, useRef, useState } from "preact/hooks";
import type { Stand } from "./app";

export function navigationUrl(stand: Stand) {
  const point = stand.coordinates;
  return point ? `https://www.google.com/maps/dir/?api=1&destination=${point.latitude},${point.longitude}&travelmode=walking` : "";
}

export function StandMap({ stands, favorites, onFavorite, onOpen }: {
  stands: Stand[]; favorites: string[]; onFavorite: (id: string) => void; onOpen: (id: string) => void;
}) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const user = useRef<L.LayerGroup | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [position, setPosition] = useState<L.LatLngTuple | null>(null);
  const [status, setStatus] = useState("Dein Standort wird ermittelt …");
  const [tileError, setTileError] = useState(false);
  const located = stands.filter((s) => s.coordinates);
  const missing = stands.filter((s) => !s.coordinates);
  const current = stands.find((s) => s.id === selected);

  useEffect(() => {
    if (!container.current || !located.length) return;
    const points = located.map((s): L.LatLngTuple => [s.coordinates!.latitude, s.coordinates!.longitude]);
    const center: L.LatLngTuple = [points.reduce((n, p) => n + p[0], 0) / points.length, points.reduce((n, p) => n + p[1], 0) / points.length];
    const instance = L.map(container.current, { scrollWheelZoom: false });
    // Symmetric bounds keep the mean coordinate at the center and all stands visible on small screens.
    const bounds = L.latLngBounds(points);
    for (const point of points) bounds.extend([2 * center[0] - point[0], 2 * center[1] - point[1]]);
    instance.fitBounds(bounds, { padding: [28, 28], maxZoom: 17 });
    map.current = instance;
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>',
    }).on("tileerror", () => setTileError(true)).addTo(instance);
    user.current = L.layerGroup().addTo(instance);
    let alive = true;
    let watch: number | undefined;
    if (!navigator.geolocation) {
      setStatus("Standort nicht verfügbar. Die Karte zeigt die Mitte der Stände.");
    } else {
      watch = navigator.geolocation.watchPosition(({ coords }) => {
        if (!alive) return;
        const point: L.LatLngTuple = [coords.latitude, coords.longitude];
        setPosition(point);
        setStatus(`Dein Standort · Genauigkeit ca. ${Math.round(coords.accuracy)} m`);
        user.current!.clearLayers();
        L.circle(point, { radius: coords.accuracy, color: "#286bb5", weight: 1, fillOpacity: 0.08, interactive: false }).addTo(user.current!);
        L.circleMarker(point, { radius: 8, color: "white", weight: 3, fillColor: "#286bb5", fillOpacity: 1 }).bindTooltip("Dein Standort").addTo(user.current!);
      }, (error) => {
        if (!alive) return;
        setStatus(error.code === 1 ? "Standortzugriff abgelehnt. Die Karte zeigt die Mitte der Stände." : "Standort nicht verfügbar. Die Karte zeigt die Mitte der Stände.");
      }, { enableHighAccuracy: true, timeout: 15000, maximumAge: 30000 });
    }
    return () => {
      alive = false;
      if (watch !== undefined) navigator.geolocation.clearWatch(watch);
      instance.remove();
      map.current = null;
    };
  }, [stands]);

  useEffect(() => {
    if (!map.current) return;
    const markers = L.layerGroup().addTo(map.current);
    for (const stand of located) {
      const favorite = favorites.includes(stand.id);
      const label = `${stand.name} · Stand ${stand.standNumber}${favorite ? " · Gemerkt" : ""}`;
      const marker = L.marker([stand.coordinates!.latitude, stand.coordinates!.longitude], {
        icon: L.divIcon({ className: `stand-map-marker ${favorite ? "favorite-marker" : ""} ${selected === stand.id ? "selected-marker" : ""}`, html: `<span aria-hidden="true">${favorite ? "♥" : stand.standNumber}</span>`, iconSize: [36, 36], iconAnchor: [18, 18] }),
        title: label, alt: label, keyboard: true, zIndexOffset: favorite ? 100 : 0,
      }).addTo(markers).on("click", () => setSelected(stand.id));
      marker.getElement()?.setAttribute("aria-label", label);
    }
    return () => { markers.remove(); };
  }, [stands, favorites, selected]);

  return <main class="map-page page-width">
    <h1>Die MarketBites-Karte</h1>
    <p>Alle Stände auf einen Blick. <span class="map-heart">♥</span> = deine Merkliste. Tippe auf einen Stand.</p>
    <div class="map-toolbar">
      <button class="button secondary" disabled={!position} onClick={() => position && map.current?.setView(position, 18)}>Mein Standort</button>
      <button class="button secondary" onClick={() => map.current?.fitBounds(located.map((s): L.LatLngTuple => [s.coordinates!.latitude, s.coordinates!.longitude]), { padding: [30, 30], maxZoom: 17 })}>Alle Stände</button>
    </div>
    <p role="status" class="small-note">{status}</p>
    {tileError && <p role="alert">Kartenhintergrund konnte nicht geladen werden. Die Standmarker und Navigation bleiben nutzbar.</p>}
    <div ref={container} class="stand-map" aria-label="Karte der Marktstände in Bonn" />
    <section class="map-selection" aria-label="Ausgewählter Stand" aria-live="polite">
      {current ? <>
        <h2>{current.name}</h2>
        <p>{current.area} · Stand {current.standNumber}{current.coordinates?.approximate ? " · Ungefähre Position" : ""}</p>
        <div class="map-actions">
          <button class="button secondary" onClick={() => onFavorite(current.id)} aria-pressed={favorites.includes(current.id)}>{favorites.includes(current.id) ? "♥ Gemerkt" : "♡ Merken"}</button>
          <button class="button secondary" onClick={() => onOpen(current.id)}>Stand ansehen</button>
        </div>
      </> : <p>Wähle einen Stand auf der Karte, um ihn anzusehen oder zu merken.</p>}
    </section>
    {missing.length > 0 && <p class="small-note">Noch ohne Kartenposition: {missing.map((s, i) => <span key={s.id}>{i > 0 && ", "}<button class="map-text-link" onClick={() => onOpen(s.id)}>{s.name}</button></span>)}.</p>}
  </main>;
}
