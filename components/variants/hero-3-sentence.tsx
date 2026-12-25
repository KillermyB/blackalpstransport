"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type MouseEvent } from "react";
import { addDays, toZurich } from "@/components/booking/dates";
import { ALT_MAX, VIEW_W, areaPath, describe, formatDuration } from "@/components/routes/geometry";
import { buttonClass } from "@/components/ui/button";
import { bookingConfig } from "@/lib/booking/config";
import { origin } from "@/lib/routes";
import { Place } from "./hero-3-place";
import { altitudes, CEILING, dayText, ems, FLOOR, link, mountainLabels, nextSaturday, peopleOptions, stretch, tripOf, type Trip } from "./hero-3-words";

/** Largeur d'une ligne en cadratins, un peu de jeu compris : phrase sur trois lignes, puis sur cinq. */
const WIDE = 12.9;
const TALL = 7.9;

/** Resserre le mot `text` pour que sa ligne tienne, dans les deux mises en page. */
const fit = (text: string, wide: string, tall: string) =>
  ({ "--wide": stretch(text, WIDE - ems(wide)), "--tall": stretch(text, TALL - ems(tall)) }) as CSSProperties;

const never = () => () => {};
const today = () => toZurich(Date.now()).date;

const openPicker = (input: HTMLInputElement) => {
  try { input.showPicker(); } catch {}
};

/** Le relief du trajet, d'un bord à l'autre. Le tracé est écrit dans le DOM pendant le mouvement. */
function Mountain({ trip }: { trip: Trip | null }) {
  const area = useRef<SVGPathElement>(null);
  const [first] = useState(() => altitudes(trip));
  const shown = useRef(first);
  const key = trip ? `${trip.route.id}${trip.reversed}` : "";

  useEffect(() => {
    const from = shown.current;
    const to = altitudes(trip);
    const draw = (alts: number[]) => {
      shown.current = alts;
      area.current?.setAttribute("d", areaPath(alts));
    };
    if (from.every((a, i) => a === to[i])) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(to);
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / 600);
      const rest = (1 - t) ** 4;
      draw(t === 1 ? to : to.map((a, i) => a + (from[i] - a) * rest));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
    // `key` résume le trajet : l'objet, lui, change à chaque rendu.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  const labels = trip ? mountainLabels(trip) : [];

  return (
    <div className="h3-mountain" {...(trip ? { role: "img", "aria-label": describe(trip.route) } : { "aria-hidden": true })}>
      <svg viewBox={`0 ${ALT_MAX - CEILING} ${VIEW_W} ${CEILING - FLOOR}`} preserveAspectRatio="none" aria-hidden="true">
        <path ref={area} d={areaPath(first)} fill="var(--color-laque)" />
      </svg>
      <div key={key} aria-hidden="true">
        {labels.map((l) => (
          <span
            key={l.text}
            className={`small nums ${l.peak ? "h3-peak" : "h3-stop"}`}
            data-side={l.side}
            style={{ "--x": `${l.x * 100}%`, bottom: `${((l.alt - FLOOR) / (CEILING - FLOOR)) * 100}%` } as CSSProperties}
          >
            {l.text}
          </span>
        ))}
      </div>
    </div>
  );
}

/** La réservation écrite comme une phrase. Sans JavaScript, un simple formulaire GET. */
export function Sentence() {
  const [trip, setTrip] = useState({ depart: origin.name, arrivee: "Zermatt" });
  // Ce qui est en cours de frappe ; le relief et l'article attendent que le lieu soit choisi.
  const [typing, setTyping] = useState(trip);
  const [picked, setPicked] = useState<string | null>(null);
  const [passagers, setPassagers] = useState(2);
  // Page statique : le jour n'existe que dans le navigateur, jamais dans le HTML du serveur.
  const now = useSyncExternalStore(never, today, () => "");

  const date = picked ?? (now && nextSaturday(now));
  const day = now ? (dayText(date, now) ?? "jour à choisir") : "samedi prochain";
  const people = peopleOptions[passagers - 1].text;
  const from = link("de", trip.depart);
  const to = link("pour", trip.arrivee);
  const known = tripOf(trip.depart, trip.arrivee);

  const set = (name: keyof typeof trip) => ({
    onValue: (v: string) => setTyping((t) => ({ ...t, [name]: v })),
    onSettle: (v: string) => { setTyping((t) => ({ ...t, [name]: v })); setTrip((t) => ({ ...t, [name]: v })); },
  });

  return (
    <form action="/reservation" noValidate autoComplete="off" aria-label="Demande de trajet" className="h3-form">
      <div className="h3-sentence">
        <div className="h3-line">
          <span className="h3-half">Je pars </span>
          <span className="h3-half" style={fit(typing.depart || "où", `Je pars ${from}`, from)}>
            {from}<Place name="depart" label="Lieu de départ" value={typing.depart} other={trip.arrivee} {...set("depart")} />
          </span>
        </div>
        <div className="h3-line" style={fit(typing.arrivee || "où", `${to},`, `${to},`)}>
          {to}<Place name="arrivee" label="Destination" value={typing.arrivee} other={trip.depart} {...set("arrivee")} />,
        </div>
        <div className="h3-line">
          <span className="h3-half" style={fit(day, `, ${people}.`, ",")}>
            <label htmlFor="h3-date" className="sr-only">Date du trajet</label>
            <span className="h3-field h3-date">
              <span aria-hidden="true" className="h3-ghost">{day}</span>
              <input
                id="h3-date"
                name="date"
                type="date"
                min={now || undefined}
                max={now ? addDays(now, bookingConfig.maxDaysAhead - 1) : undefined}
                value={date}
                onChange={(e) => setPicked(e.target.value)}
                // Au doigt, le navigateur ouvre déjà le calendrier lui-même.
                onClick={(e: MouseEvent<HTMLInputElement>) => matchMedia("(pointer: fine)").matches && openPicker(e.currentTarget)}
                onKeyDown={(e: KeyboardEvent<HTMLInputElement>) => {
                  if (e.key !== "Enter" && e.key !== " ") return;
                  e.preventDefault();
                  openPicker(e.currentTarget);
                }}
              />
            </span>,{" "}
          </span>
          <span className="h3-half">
            <label htmlFor="h3-passagers" className="sr-only">Nombre de passagers</label>
            <span className="h3-field">
              <span aria-hidden="true" className="h3-ghost">{people}</span>
              <select id="h3-passagers" name="passagers" value={passagers} onChange={(e) => setPassagers(Number(e.target.value))}>
                {peopleOptions.map((o) => <option key={o.value} value={o.value}>{o.text}</option>)}
              </select>
            </span>.
          </span>
        </div>
      </div>

      <Mountain trip={known} />

      <div className="h3-foot">
        <p className="h3-facts nums" aria-live="polite">
          {known ? (
            <>
              <span>{known.reversed ? `${known.route.name} – ${origin.name}` : `${origin.name} – ${known.route.name}`}</span>
              <span>{known.route.km}&nbsp;km</span>
              <span><span className="sm:hidden">env.</span><span className="max-sm:hidden">environ</span> {formatDuration(known.route.minutes)}</span>
            </>
          ) : (
            <span>Sur mesure. Nous vous répondons avec le prix.</span>
          )}
        </p>
        <button type="submit" className={buttonClass("snow", "h3-submit")}>
          Réserver ce trajet <ArrowRight aria-hidden size={20} strokeWidth={1.5} />
        </button>
      </div>
    </form>
  );
}
