"use client";

import { ArrowRight, Maximize, Minus, Plus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState, type PointerEvent } from "react";
import { formatAlt, formatDuration } from "@/components/routes/geometry";
import { ButtonLink } from "@/components/ui/button";
import { destinations, origin, type Destination } from "@/lib/routes";
import { trips } from "./map-data";
import { goal, home, MapStage, type Pin } from "./map-stage";
import reliefSmall from "./relief-petit.webp";
import valaisSmall from "./relief-valais-petit.webp";
import valais from "./relief-valais.webp";
import relief from "./relief.webp";
import "./map.css";

const byTime = [...destinations].sort((a, b) => a.minutes - b.minutes);
/** Une destination ajoutée à lib/routes.ts entre dans la liste ; sur la carte, il lui faut aussi un tracé. */
const drawn = byTime.filter((d) => trips[d.id]);
const bookingHref = (d: Destination) => `/reservation?depart=${encodeURIComponent(origin.name)}&arrivee=${encodeURIComponent(d.name)}`;
const altitude = (d: Destination, name: string) => d.profile.find((p) => p.label === name)?.alt;

/** De quel côté du point s'écrit chaque nom : vue d'ensemble, puis trajet choisi. */
const side: Record<string, [overview: string, chosen?: string]> = {
  "sion-aeroport": ["sw"], "crans-montana": ["n"], verbier: ["s", "ne"], "saas-fee": ["e"], zermatt: ["s", "e"], lausanne: ["n"],
  berne: ["e"], "geneve-aeroport": ["s"], "milan-malpensa": ["w"], "zurich-aeroport": ["n"],
};
const stopSide: Record<string, string> = {
  Viège: "ne", Stalden: "e", "Saint-Nicolas": "w", Täsch: "e", Sion: "n", Martigny: "w", Sembrancher: "s", "Le Châble": "e", Villeneuve: "e",
  "Hauts de Lausanne": "ne", Nyon: "w", Flanthey: "w", Lens: "w", "Saint-Léonard": "n", "Saas-Grund": "e", Brigue: "nw", "Col du Simplon": "w",
  Gondo: "s", Domodossola: "e", "Châtel-St-Denis": "w", Berne: "e", Puidoux: "n", Bulle: "e", Fribourg: "w",
};

/** La carte des trajets : le vrai relief des Alpes, le Valais éclairé, et la vraie route vers chaque destination. */
export function GrangesMap() {
  const [chosen, setChosen] = useState<Destination | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const stage = useRef<MapStage | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    const el = canvas.current!;
    const wide = matchMedia("(min-width: 64rem)");
    const map = new MapStage(el, () => {
      const list = aside.current!.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      return wide.matches
        ? { left: list.right - box.left + 116, top: 68, right: 150, bottom: 108 }
        : { left: 44, top: 44, right: 44, bottom: 52 };
    });
    stage.current = map;
    const pins: Pin[] = [...layer.current!.querySelectorAll<HTMLElement>("[data-x]")].map((pin) => ({
      el: pin, x: Number(pin.dataset.x), y: Number(pin.dataset.y), trip: pin.dataset.trip, at: pin.dataset.at ? Number(pin.dataset.at) : undefined,
    }));
    map.setPins(pins);
    const size = new ResizeObserver(() => map.resize());
    size.observe(el);
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      map.load({ base: [relief.src, reliefSmall.src], valais: [valais.src, valaisSmall.src] });
    }, { rootMargin: "900px" });
    const seen = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      seen.disconnect();
      map.open();
    }, { threshold: 0.35 });
    near.observe(el);
    seen.observe(el);
    // Pincer le pavé tactile grossit la carte ; la molette seule fait toujours défiler la page.
    const wheel = (e: WheelEvent) => {
      if (!e.ctrlKey) return;
      e.preventDefault();
      const box = el.getBoundingClientRect();
      map.zoom(Math.exp(-e.deltaY / 90), { x: e.clientX - box.left, y: e.clientY - box.top }, true);
    };
    const view = layer.current!;
    view.addEventListener("wheel", wheel, { passive: false });
    return () => {
      size.disconnect();
      near.disconnect();
      seen.disconnect();
      view.removeEventListener("wheel", wheel);
      map.stop();
    };
  }, []);

  const hover = (id: string | null) => {
    setPeek(id);
    stage.current?.hover(id);
  };
  const choose = (d: Destination | null) => {
    setChosen(d);
    setPeek(null);
    stage.current?.select(d && trips[d.id] ? d.id : null);
    // Sur téléphone, l'élément choisi revient au centre de la bande sans faire défiler la page.
    const row = tabs.current;
    const item = d && row?.querySelector(`[value="${d.id}"]`)?.closest("label");
    if (!row || !item || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const onDown = (e: PointerEvent) => {
    if (e.button || (e.target as Element).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!drag.current) return;
    stage.current?.pan(e.clientX - drag.current.x, e.clientY - drag.current.y);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => { drag.current = null; };
  const over = (id: string) => ({ onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") hover(id); }, onPointerLeave: () => hover(null) });

  return (
    <section id="carte" aria-labelledby="carte-titre" className="gmap bg-laque text-neige">
      {/* La carte redit la liste : elle est muette pour un lecteur d'écran, et tout se choisit aussi au clavier. */}
      <div aria-hidden="true" className="gmap-stage">
        <canvas ref={canvas} className="gmap-canvas" />
        <div
          ref={layer} className="gmap-layer" data-chosen={chosen?.id} data-peek={peek ?? undefined}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        >
          {drawn.flatMap((d) => trips[d.id].stops.map((s) => {
            const alt = altitude(d, s.name);
            return (
              <span key={`${d.id}-${s.name}`} data-x={s.x} data-y={s.y} data-trip={d.id} data-at={s.at} data-on={d.id === chosen?.id || undefined} className={`gmap-pin gmap-stop gmap-${stopSide[s.name]}`}>
                <span>{s.name}{alt && alt > 1000 ? <b className="nums">{formatAlt(alt)}</b> : null}</span>
              </span>
            );
          }))}
          {drawn.map((d) => (
            <button
              key={d.id} type="button" tabIndex={-1} onClick={() => choose(d)} {...over(d.id)}
              data-x={goal(d.id)[0]} data-y={goal(d.id)[1]} data-trip={d.id} data-on={d.id === chosen?.id || d.id === peek || undefined}
              className={`gmap-pin gmap-goal gmap-${side[d.id]?.[d.id === chosen?.id ? 1 : 0] ?? side[d.id]?.[0] ?? "e"}`}
            >
              <span>{d.name}<b className="nums">{formatDuration(d.minutes)}</b></span>
            </button>
          ))}
          <span data-x={home[0]} data-y={home[1]} className="gmap-pin gmap-home gmap-e"><span>{origin.name}</span></span>
        </div>
        <div className="gmap-zoom">
          <button type="button" tabIndex={-1} onClick={() => stage.current?.zoom(1.7)}><Plus size={20} strokeWidth={1.5} /></button>
          <button type="button" tabIndex={-1} onClick={() => stage.current?.zoom(1 / 1.7)}><Minus size={20} strokeWidth={1.5} /></button>
          <button type="button" tabIndex={-1} onClick={() => choose(null)}><Maximize size={18} strokeWidth={1.5} /></button>
        </div>
      </div>

      <div className="gmap-text wrap">
        <div ref={aside} className="gmap-aside">
          <h2 id="carte-titre" className="display-lg">En route <br className="max-lg:hidden" />depuis&nbsp;Granges</h2>

          <fieldset className="gmap-choice">
            <legend className="sr-only">Destination au départ de Granges</legend>
            <div ref={tabs} className="gmap-list">
              {byTime.map((d) => (
                <label key={d.id} className="gmap-row" {...over(d.id)}>
                  <input
                    type="radio" name="carte" value={d.id} checked={d.id === chosen?.id} autoComplete="off"
                    onChange={() => choose(d)} onClick={() => d.id === chosen?.id && choose(null)}
                  />
                  <span>{d.name}</span>
                  <span className="nums gmap-time">{formatDuration(d.minutes)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="gmap-panel">
            {/* Les textes occupent tous la même case : choisir une destination ne déplace rien. */}
            <div className="gmap-notes">
              <p data-on={!chosen || undefined} aria-hidden={chosen !== null}>
                Choisissez une destination pour voir la route. Durées indicatives, sans&nbsp;trafic.
              </p>
              {destinations.map((d) => (
                <p key={d.id} data-on={d.id === chosen?.id || undefined} aria-hidden={d.id !== chosen?.id}>
                  <span className="nums text-neige">{d.km}&nbsp;km, {formatDuration(d.minutes)}{d.onward && `, ${d.onward}`}.</span> {d.note}
                </p>
              ))}
            </div>
            <div className="gmap-actions">
              <ButtonLink href={chosen ? bookingHref(chosen) : "/reservation"}>
                {chosen ? "Réserver ce trajet" : "Réserver un trajet"} <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
              </ButtonLink>
              {chosen && <button type="button" className="gmap-back" onClick={() => choose(null)}>Toute la carte</button>}
            </div>
          </div>
          <p aria-live="polite" className="sr-only">
            {chosen && `${chosen.name}\u00A0: ${chosen.km} kilomètres, ${formatDuration(chosen.minutes)}.`}
          </p>
        </div>
      </div>

      <p className="gmap-credit">
        Routes et lacs&nbsp;: © contributeurs{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>, Overture Maps.
        Relief&nbsp;: données Copernicus financées par l’Union européenne (EU-DEM), USGS (SRTM).
      </p>

      <noscript>
        <style>{".gmap-stage,.gmap-choice,.gmap-panel{display:none!important}.gmap-text{min-height:0!important}"}</style>
        <ul className="wrap gmap-plain">
          {byTime.map((d) => (
            <li key={d.id}>
              <Link href={bookingHref(d)} prefetch={false} className="nums">{d.name} <span>{d.km}&nbsp;km, {formatDuration(d.minutes)}</span></Link>
            </li>
          ))}
        </ul>
      </noscript>
    </section>
  );
}
