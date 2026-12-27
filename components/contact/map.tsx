"use client";

import { Maximize, Minus, Plus } from "lucide-react";
import { useLang } from "@/components/site/lang";
import Link from "@/components/ui/link";
import { useEffect, useRef, useState, type MouseEvent, type PointerEvent } from "react";
import { formatAlt, formatDuration } from "@/components/routes/geometry";
import { tripHref } from "@/components/routes/trip";
import { ButtonLink } from "@/components/ui/button";
import { destinationsIn, origin, placeIn, type Destination } from "@/lib/routes";
import { trips } from "./map-data";
import { goal, home, MapStage, type Pin } from "./map-stage";
import reliefSmall from "./relief-petit.webp";
import valaisSmall from "./relief-valais-petit.webp";
import valais from "./relief-valais.webp";
import relief from "./relief.webp";
import type { Lang } from "@/lib/i18n";
import "./map.css";

/** Toutes les destinations, puis celles de la carte. Une destination ajoutée à lib/routes.ts entre dans la liste ; sur la carte, il lui faut aussi un tracé. */
const listsIn = (lang: Lang) => {
  const byTime = [...destinationsIn(lang)].sort((a, b) => a.minutes - b.minutes);
  return [byTime, byTime.filter((d) => trips[d.id])];
};
const lists = { fr: listsIn("fr"), en: listsIn("en") };
const altitude = (d: Destination, name: string) => d.profile.find((p) => p.label === name)?.alt;

/** De quel côté du point s'écrit chaque nom : vue d'ensemble, puis trajet choisi. */
const side: Record<string, [overview: string, chosen?: string]> = {
  "sion-aeroport": ["sw"], "crans-montana": ["n"], verbier: ["s", "ne"], "saas-fee": ["e", "sw"], zermatt: ["se", "e"], lausanne: ["n"],
  berne: ["e"], "geneve-aeroport": ["s"], "milan-malpensa": ["w"], "zurich-aeroport": ["n"],
};
const stopSide: Record<string, string> = {
  Viège: "ne", Stalden: "e", "Saint-Nicolas": "w", Täsch: "e", Sion: "nw", Martigny: "w", Sembrancher: "s", "Le Châble": "e", Villeneuve: "e",
  "Hauts de Lausanne": "ne", Nyon: "w", Flanthey: "w", Lens: "w", "Saint-Léonard": "nw", "Saas-Grund": "e", Brigue: "nw", "Col du Simplon": "w",
  Gondo: "s", Domodossola: "e", "Châtel-St-Denis": "w", Berne: "e", Puidoux: "ne", Bulle: "e", Fribourg: "w",
};

/** La carte des trajets : le vrai relief des Alpes, le Valais éclairé, et la vraie route vers chaque destination. */
export function GrangesMap() {
  const { lang, t } = useLang();
  const [byTime, drawn] = lists[lang];
  const [chosen, setChosen] = useState<Destination | null>(null);
  const [peek, setPeek] = useState<string | null>(null);
  const [moved, setMoved] = useState(false);
  const [said, setSaid] = useState("");
  const canvas = useRef<HTMLCanvasElement>(null);
  const layer = useRef<HTMLDivElement>(null);
  const aside = useRef<HTMLDivElement>(null);
  const tabs = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const tools = useRef<HTMLDivElement>(null);
  const credit = useRef<HTMLParagraphElement>(null);
  const stage = useRef<MapStage | null>(null);
  const drag = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    // Lus une fois : la carte peut encore se mesurer au moment où l'on quitte la page, quand les refs sont vides.
    const [el, text, zoom, legal] = [canvas.current!, aside.current!, tools.current!, credit.current!];
    const wide = matchMedia("(min-width: 64rem)");
    const map = new MapStage(el, () => {
      const list = text.getBoundingClientRect();
      const box = el.getBoundingClientRect();
      const blocks = [zoom, legal].map((e) => e.getBoundingClientRect()).filter((r) => r.width)
        .map((r) => ({ x0: r.left - box.left - 6, y0: r.top - box.top - 4, x1: r.right - box.left + 6, y1: r.bottom - box.top + 4 }));
      return wide.matches
        ? { left: list.right - box.left + 116, top: 68, right: 150, bottom: 108, blocks }
        : { left: 44, top: 44, right: 44, bottom: 52, blocks };
    }, setMoved);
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
    }, { rootMargin: wide.matches ? "900px" : "400px" });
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
      // Un cran de molette de souris vaut 100 : ramené à l'ampleur d'un pincement.
      map.zoom(Math.exp(-Math.max(-30, Math.min(30, e.deltaY)) / 90), { x: e.clientX - box.left, y: e.clientY - box.top });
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

  // Au doigt, le bouton de recentrage n'existe qu'une fois la carte déplacée.
  useEffect(() => stage.current?.measure(), [moved]);

  const hover = (id: string | null) => {
    setPeek(id);
    stage.current?.hover(id);
  };
  const choose = (d: Destination | null) => {
    if (!d && !chosen) return;
    setChosen(d);
    setPeek(null);
    setSaid(d ? t(`${d.name}\u00A0: ${d.km} kilomètres, ${formatDuration(d.minutes)}.`, `${d.name}: ${d.km} kilometres, ${formatDuration(d.minutes)}.`) : t("Toute la carte est affichée.", "The whole map is shown."));
    stage.current?.select(d && trips[d.id] ? d.id : null);
    const row = tabs.current!;
    const item = d && row.querySelector(`[value="${d.id}"]`)?.closest("label");
    if (!item || matchMedia("(min-width: 64rem)").matches) return;
    // Sur téléphone, l'élément choisi revient au centre de la bande, et la page monte juste assez pour montrer le bouton.
    const behavior = matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth";
    row.scrollTo({ left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2, behavior });
    const hidden = actions.current!.getBoundingClientRect().bottom + 16 - innerHeight;
    const top = Math.min(hidden, row.getBoundingClientRect().top - 80);
    if (top > 0) scrollBy({ top, behavior });
  };
  /** Le bouton disparaît avec le choix : le focus revient sur la destination qu'on quitte. */
  const reset = (e: MouseEvent) => {
    tabs.current!.querySelector<HTMLElement>(`[value="${chosen?.id}"]`)?.focus({ preventScroll: e.detail > 0 });
    choose(null);
  };
  /** D'abord revenir au trajet choisi si la carte a bougé, puis à tout le réseau. */
  const fit = () => (moved ? stage.current?.recenter() : choose(null));

  const onDown = (e: PointerEvent) => {
    if (e.button || (e.target as Element).closest("button")) return;
    drag.current = { x: e.clientX, y: e.clientY };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onMove = (e: PointerEvent) => {
    if (!drag.current) return;
    const [dx, dy] = [e.clientX - drag.current.x, e.clientY - drag.current.y];
    if (dx || dy) stage.current?.pan(dx, dy);
    drag.current = { x: e.clientX, y: e.clientY };
  };
  const onUp = () => { drag.current = null; };
  const over = (id: string) => ({ onPointerEnter: (e: PointerEvent) => { if (e.pointerType === "mouse") hover(id); }, onPointerLeave: () => hover(null) });

  return (
    <section id="carte" aria-labelledby="carte-titre" className="gmap bg-laque text-neige">
      <div className="gmap-text wrap">
        <div ref={aside} className="gmap-aside">
          <h2 id="carte-titre" className="display-lg">{t("En route", "On the road")} <br className="max-lg:hidden" />{t("depuis\u00A0Granges", "from\u00A0Granges")}</h2>

          <fieldset className="gmap-choice">
            <legend className="sr-only">{t("Destination au départ de Granges", "Destination from Granges")}</legend>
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
                {t("Choisissez une destination pour voir la route. Durées indicatives, sans\u00A0trafic.", "Choose a destination to see the road. Approximate times, without\u00A0traffic.")}
              </p>
              {destinationsIn(lang).map((d) => (
                <p key={d.id} data-on={d.id === chosen?.id || undefined} aria-hidden={d.id !== chosen?.id}>
                  <span className="nums text-neige">{d.km}&nbsp;km, {formatDuration(d.minutes)}{d.onward && `, ${d.onward}`}.</span> {d.note}
                </p>
              ))}
            </div>
            <div ref={actions} className="gmap-actions">
              <ButtonLink href={chosen ? tripHref(chosen) : "/reservation"}>{chosen ? t("Réserver ce trajet", "Book this ride") : t("Réserver un trajet", "Book a ride")}</ButtonLink>
              {chosen && <button type="button" className="gmap-back" onClick={reset}>{t("Toute la carte", "Whole map")}</button>}
            </div>
          </div>
          <p aria-live="polite" className="sr-only">{said}</p>
        </div>
      </div>

      {/* La carte redit la liste : elle est muette pour un lecteur d'écran, et tout se choisit aussi au clavier. */}
      <div className="gmap-stage">
        <canvas ref={canvas} aria-hidden="true" className="gmap-canvas" />
        <div
          ref={layer} aria-hidden="true" className="gmap-layer" data-chosen={chosen?.id} data-peek={peek ?? undefined}
          onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        >
          {drawn.flatMap((d) => trips[d.id].stops.map((s) => {
            const alt = altitude(d, placeIn(lang, s.name));
            return (
              <span key={`${d.id}-${s.name}`} data-x={s.x} data-y={s.y} data-trip={d.id} data-at={s.at} data-on={d.id === chosen?.id || undefined} className={`gmap-pin gmap-stop gmap-${stopSide[s.name]}`}>
                <span>{placeIn(lang, s.name)}{alt && alt > 1000 ? <b className="nums">{formatAlt(alt)}</b> : null}</span>
              </span>
            );
          }))}
          {drawn.map((d) => (
            <button
              // Le focus reste dans la liste : ce calque est muet.
              key={d.id} type="button" tabIndex={-1} onMouseDown={(e) => e.preventDefault()} onClick={() => choose(d)} {...over(d.id)}
              data-x={goal(d.id)[0]} data-y={goal(d.id)[1]} data-trip={d.id} data-on={d.id === chosen?.id || d.id === peek || undefined}
              className={`gmap-pin gmap-goal gmap-${side[d.id]?.[d.id === chosen?.id ? 1 : 0] ?? side[d.id]?.[0] ?? "e"}`}
            >
              <span>{d.name}<b className="nums">{formatDuration(d.minutes)}</b></span>
            </button>
          ))}
          <span data-x={home[0]} data-y={home[1]} className="gmap-pin gmap-home gmap-e"><span>{origin.name}</span></span>
        </div>
        <div ref={tools} role="group" aria-label={t("Vue de la carte", "Map view")} data-moved={moved || undefined} className="gmap-zoom">
          <button type="button" aria-label={t("Agrandir la carte", "Zoom in")} onClick={() => stage.current?.zoom(1.7)}><Plus aria-hidden size={20} strokeWidth={1.5} /></button>
          <button type="button" aria-label={t("Réduire la carte", "Zoom out")} onClick={() => stage.current?.zoom(1 / 1.7)}><Minus aria-hidden size={20} strokeWidth={1.5} /></button>
          <button type="button" aria-label={moved ? t("Recentrer la carte", "Recentre the map") : t("Voir toute la carte", "See the whole map")} aria-disabled={!moved && !chosen} onClick={fit}><Maximize aria-hidden size={18} strokeWidth={1.5} /></button>
        </div>
      </div>

      <p ref={credit} className="gmap-credit">
        {t("Routes et lacs\u00A0: © contributeurs", "Roads and lakes: ©")}{" "}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>{t("", " contributors")}, Overture Maps.{" "}
        {t("Relief\u00A0: données Copernicus financées par l’Union européenne (EU-DEM), USGS (SRTM).", "Terrain: Copernicus data funded by the European Union (EU-DEM), USGS (SRTM).")}
      </p>

      <noscript>
        <style>{".gmap-stage,.gmap-choice,.gmap-panel{display:none!important}.gmap-text{min-height:0!important}"}</style>
        <ul className="wrap gmap-plain">
          {byTime.map((d) => (
            <li key={d.id}>
              <Link href={tripHref(d)} prefetch={false} className="nums">{d.name} <span>{d.km}&nbsp;km, {formatDuration(d.minutes)}</span></Link>
            </li>
          ))}
        </ul>
      </noscript>
    </section>
  );
}
