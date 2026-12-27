"use client";

import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { useLang } from "@/components/site/lang";
import { altitudeAt, sample } from "@/components/routes/geometry";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { shortName } from "@/lib/fleet";
import { pick, type Lang } from "@/lib/i18n";
import type { Destination } from "@/lib/routes";
import { formatDateShort, formatTime } from "./dates";
import { party, routeText, type Draft } from "./draft";
import { knownRoute } from "./places";
import { rank, stepsOf, type Step } from "./steps";

/** Assez de points pour que les sommets de la crête restent des angles. */
const N = 201;
const W = 1200;
const H = 220;

/** Hauteurs à pas régulier d'un tracé fait de M, L et C. */
function heights(path: string): number[] {
  const points: [number, number][] = [];
  for (const [, op, body] of path.matchAll(/([MLC])([^MLC]+)/g)) {
    const n = body.trim().split(/[\s,]+/).map(Number);
    if (op !== "C") { points.push([n[0], n[1]]); continue; }
    const [x0, y0] = points.at(-1)!;
    for (let i = 1; i <= 8; i++) {
      const t = i / 8, u = 1 - t;
      const at = (a: number, b: number, c: number, d: number) => u * u * u * a + 3 * u * u * t * b + 3 * u * t * t * c + t * t * t * d;
      points.push([at(x0, n[0], n[2], n[4]), at(y0, n[1], n[3], n[5])]);
    }
  }
  return Array.from({ length: N }, (_, i) => {
    const x = (i / (N - 1)) * W;
    const k = Math.max(1, points.findIndex((p) => p[0] >= x));
    const [a, b] = [points[k - 1], points[k]];
    return a[1] + ((b[1] - a[1]) * (x - a[0])) / (b[0] - a[0]);
  });
}
const ridge = heights(RIDGE_LINE);

/** Trajet connu des deux côtés, et son sens. */
function draftRoute(d: Pick<Draft, "depart" | "arrivee">) {
  const route = d.depart.trim() && d.arrivee.trim() ? knownRoute(d.depart, d.arrivee) : undefined;
  return { route, reversed: !!route && knownRoute("", d.arrivee) !== route };
}

/**
 * Altitudes d'une route qui ne touche pas Granges, comme Crans-Montana → Genève : les deux
 * routes connues, jointes au dernier point qu’elles ont en commun. Pour le dessin seulement :
 * la distance et la durée viennent de lib/pickup.ts.
 */
function joined(from: Destination, to: Destination): number[] {
  const fork = from.profile.findLast((p) => to.profile.some((q) => q.km === p.km && q.alt === p.alt))?.km ?? 0;
  const down = from.km - fork;
  const total = down + to.km - fork;
  return Array.from({ length: N }, (_, i) => {
    const km = (i / (N - 1)) * total;
    return km < down ? altitudeAt(from.profile, from.km - km) : altitudeAt(to.profile, fork + km - down);
  });
}

function altitudes(d: Pick<Draft, "depart" | "arrivee">): number[] | null {
  const { route, reversed } = draftRoute(d);
  if (route) {
    const all = sample(route);
    const alts = Array.from({ length: N }, (_, i) => all[Math.round((i / (N - 1)) * (all.length - 1))]);
    return reversed ? alts.reverse() : alts;
  }
  if (!d.depart.trim() || !d.arrivee.trim()) return null;
  const [from, to] = [knownRoute("", d.depart), knownRoute("", d.arrivee)];
  return from && to && from !== to ? joined(from, to) : null;
}

/** Relief du trajet, dans le cadre de la crête du logo ; la crête elle-même tant que la route est inconnue. */
export function relief(d: Pick<Draft, "depart" | "arrivee">): number[] {
  const alts = altitudes(d);
  if (!alts) return ridge;
  const low = Math.min(...alts);
  const span = Math.max(700, Math.max(...alts) - low);
  return alts.map((a) => 196 - ((a - low) / span) * 186);
}

type Shape = { ys: number[]; at: number };
const heightAt = ({ ys, at }: Shape) => {
  const i = Math.min(N - 2, Math.floor(at * (N - 1)));
  return ys[i] + (ys[i + 1] - ys[i]) * (at * (N - 1) - i);
};
export const line = (ys: number[]) => `M${ys.map((y, i) => `${((i / (N - 1)) * W).toFixed(0)},${y.toFixed(1)}`).join(" L")}`;
const travelled = (s: Shape) => {
  const done = s.ys.slice(0, Math.floor(s.at * (N - 1)) + 1).map((y, i) => `${((i / (N - 1)) * W).toFixed(0)},${y.toFixed(1)}`);
  return `M${[...done, `${(s.at * W).toFixed(1)},${heightAt(s).toFixed(1)}`].join(" L")}`;
};

/** Où était le trait, dans la page, quand la dernière question a disparu : l'écran de fin le reprend de là. */
let left: { top: number; height: number; at: number } | null = null;
export const railLeft = () => (left && performance.now() - left.at < 500 ? left : null);

/** La crête du logo devient le relief du trajet choisi ; un point la parcourt, question après question. */
function Relief({ draft, at, last }: { draft: Draft; at: number; last: boolean }) {
  const { depart, arrivee } = draft;
  const ys = useMemo(() => relief({ depart, arrivee }), [depart, arrivee]);
  // Dessin de départ ; ensuite l'animation écrit directement dans le tracé.
  const [start] = useState<Shape>({ ys, at });
  const now = useRef(start);
  const whole = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const box = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    if (!last) return;
    const el = box.current!;
    return () => {
      const { top, height } = el.getBoundingClientRect();
      left = { top: top + window.scrollY, height, at: performance.now() };
    };
  }, [last]);

  useEffect(() => {
    const from = now.current;
    if (from.ys === ys && from.at === at) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let began = 0;
    const draw = (time: number) => {
      began ||= time;
      const t = calm ? 1 : Math.min(1, (time - began) / 700);
      const k = 1 - (1 - t) ** 3;
      const s: Shape = t === 1 ? { ys, at } : { ys: ys.map((y, i) => from.ys[i] + (y - from.ys[i]) * k), at: from.at + (at - from.at) * k };
      now.current = s;
      whole.current?.setAttribute("d", line(s.ys));
      done.current?.setAttribute("d", travelled(s));
      if (dot.current) {
        dot.current.style.left = `${s.at * 100}%`;
        dot.current.style.top = `${(heightAt(s) / H) * 100}%`;
      }
      if (t < 1) frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [ys, at]);

  return (
    <div ref={box} aria-hidden className="booking-relief relative">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none" className="absolute inset-0 size-full overflow-visible">
        <path ref={whole} d={line(start.ys)} stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path ref={done} d={travelled(start)} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span ref={dot} style={{ left: `${start.at * 100}%`, top: `${(heightAt(start) / H) * 100}%` }} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-laque bg-neige outline-2 outline-neige" />
    </div>
  );
}

/** Nom de la question, long puis court */
const names: Record<Lang, Record<Step, [string, string]>> = {
  fr: { trajet: ["Trajet", "Trajet"], horaire: ["Jour et heure", "Date"], retour: ["Retour", "Retour"], vehicule: ["Véhicule", "Véhicule"], contact: ["Contact", "Contact"] },
  en: { trajet: ["Ride", "Ride"], horaire: ["Day and time", "Date"], retour: ["Return", "Return"], vehicule: ["Vehicle", "Vehicle"], contact: ["Contact", "Contact"] },
};

const at = (date: string, time: string, lang: Lang) => [date && formatDateShort(date, lang), time && formatTime(time, lang)].filter(Boolean).join(", ");
const car = (d: Draft, lang: Lang) => (d.vehicule ? shortName(d.vehicule, lang) : "");
const lasting = (d: Draft, lang: Lang) => (d.type === "mise-a-disposition" && d.heure ? `, ${pick(lang)("pendant", "for")} ${d.dureeHeures}\u00A0h` : "");

/** Réponse donnée à une question. Pas encore vue, elle ne montre que ce qu'un lien a déjà rempli : « Classe S », « 8 h ». */
function answer(s: Step, d: Draft, seen: boolean, lang: Lang): string {
  switch (s) {
    case "trajet": return routeText(d);
    case "horaire": return at(d.date, d.heure, lang) + lasting(d, lang);
    case "retour": return at(d.retourDate, d.retourHeure, lang);
    case "vehicule": return seen ? [car(d, lang), party({ ...d, fauteuils: 0 }, lang)].filter(Boolean).join(", ") : d.choisi ? car(d, lang) : "";
    case "contact": return "";
  }
}

/** Complément lu seulement à voix haute. */
const aside = (text: string) => <span className="sr-only">{`, ${text}`}</span>;

type Props = { draft: Draft; step: Step; reached: Step; limit: Step; /** La demande est en train de partir */ locked?: boolean; onStep: (s: Step) => void };

/** Le chemin parcouru : chaque réponse donnée remplace le nom de la question, et la rouvre. */
export function RouteRail({ draft, step, reached, limit, locked, onStep }: Props) {
  const { lang, t } = useLang();
  const steps = stepsOf(draft.type);
  const here = steps.indexOf(step);
  return (
    <nav aria-label={t("Étapes de la demande", "Steps of the request")} className="mx-auto w-full max-w-[60rem]">
      <Relief draft={draft} at={(here + 0.5) / steps.length} last={step === "contact"} />
      <ol className="mt-1 grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s) => {
          const on = s === step;
          const seen = rank(s) <= rank(reached);
          const open = on || (!locked && seen && rank(s) <= rank(limit));
          const said = on ? "" : answer(s, draft, seen, lang);
          const [long, brief] = names[lang][s];
          return (
            <li key={s} className="flex justify-center">
              <button
                type="button" disabled={!open} aria-current={on ? "step" : undefined} onClick={() => !on && onStep(s)}
                className={`group/rail nums flex min-h-11 max-w-full sm:pointer-fine:min-h-9 items-center px-0 min-[23rem]:px-1.5 text-[0.875rem] ${on ? "cursor-default font-medium text-neige" : open || said ? "text-brume" : "text-neige/55"}`}
              >
                {/* Le trait du survol passe sous la boîte : la coupure des longs noms est sur le mot, à l'intérieur. */}
                <span className={open && !on ? "nav-label max-w-full" : "min-w-0"}><span className="block truncate">
                  {/* Au téléphone, le nom de la question ; la réponse seulement si un lien l'a apportée. */}
                  <span className="sm:hidden">{!seen && said ? <>{said}{aside(brief)}</> : <>{brief}{said && aside(said)}</>}</span>
                  <span className="max-sm:hidden">{said ? <>{said}{aside(brief)}</> : long}</span>
                  {said && open && aside(t("modifier", "change"))}
                </span></span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
