"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { sample } from "@/components/routes/geometry";
import { RIDGE_LINE } from "@/components/ui/ridge";
import type { Destination } from "@/lib/routes";
import { formatDateShort, formatTime } from "./dates";
import type { Draft } from "./draft";
import { vehicleById } from "@/lib/fleet";
import { knownRoute } from "./places";
import { rank, stepsOf, type Step } from "./steps";

const N = 121;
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

/** Profil d'altitude du trajet, dans le cadre de la crête du logo. */
export function relief(route: Destination | undefined, reversed: boolean): number[] {
  if (!route) return ridge;
  const all = sample(route);
  const alts = Array.from({ length: N }, (_, i) => all[Math.round((i / (N - 1)) * (all.length - 1))]);
  if (reversed) alts.reverse();
  const low = Math.min(...alts);
  const span = Math.max(700, Math.max(...alts) - low);
  return alts.map((a) => 196 - ((a - low) / span) * 186);
}

/** Trajet connu des deux côtés, et son sens. */
export function draftRoute(d: Pick<Draft, "depart" | "arrivee">) {
  const route = d.depart.trim() && d.arrivee.trim() ? knownRoute(d.depart, d.arrivee) : undefined;
  return { route, reversed: !!route && knownRoute("", d.arrivee) !== route };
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

/** La crête du logo devient le relief du trajet choisi ; un point la parcourt, question après question. */
function Relief({ draft, at }: { draft: Draft; at: number }) {
  const { route, reversed } = draftRoute(draft);
  const ys = useMemo(() => relief(route, reversed), [route, reversed]);
  // Dessin de départ ; ensuite l'animation écrit directement dans le tracé.
  const [start] = useState<Shape>({ ys, at });
  const now = useRef(start);
  const whole = useRef<SVGPathElement>(null);
  const done = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);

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
    <div aria-hidden className="booking-relief relative">
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" fill="none" className="absolute inset-0 size-full overflow-visible">
        <path ref={whole} d={line(start.ys)} stroke="currentColor" strokeOpacity="0.28" strokeWidth="1.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        <path ref={done} d={travelled(start)} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span ref={dot} style={{ left: `${start.at * 100}%`, top: `${(heightAt(start) / H) * 100}%` }} className="absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-laque bg-neige outline-2 outline-neige" />
    </div>
  );
}

const names: Record<Step, [string, string]> = {
  trajet: ["Trajet", "Trajet"], horaire: ["Jour et heure", "Date"], retour: ["Retour", "Retour"], vehicule: ["Véhicule", "Véhicule"], contact: ["Contact", "Contact"],
};

const at = (date: string, time: string) => (date && time ? `${formatDateShort(date)}, ${formatTime(time)}` : "");
function answer(s: Step, d: Draft): string {
  switch (s) {
    case "trajet": return [d.depart.trim(), d.arrivee.trim()].filter(Boolean).join(" → ");
    case "horaire": return at(d.date, d.heure);
    case "retour": return at(d.retourDate, d.retourHeure);
    case "vehicule": return d.vehicule ? `${vehicleById(d.vehicule).name.replace("Mercedes ", "")}, ${d.passagers} passager${d.passagers > 1 ? "s" : ""}` : "";
    case "contact": return "";
  }
}

type Props = { draft: Draft; step: Step; reached: Step; limit: Step; onStep: (s: Step) => void };

/** Le chemin parcouru : chaque réponse donnée remplace le nom de la question, et la rouvre. */
export function RouteRail({ draft, step, reached, limit, onStep }: Props) {
  const steps = stepsOf(draft.type);
  const here = steps.indexOf(step);
  return (
    <nav aria-label="Étapes de la demande" className="mx-auto w-full max-w-[60rem]">
      <Relief draft={draft} at={(here + 0.5) / steps.length} />
      <ol className="mt-1 grid" style={{ gridTemplateColumns: `repeat(${steps.length}, minmax(0, 1fr))` }}>
        {steps.map((s) => {
          const on = s === step;
          const seen = rank(s) <= rank(reached);
          const open = on || (seen && rank(s) <= rank(limit));
          const said = seen && !on ? answer(s, draft) : "";
          const [long, brief] = names[s];
          return (
            <li key={s} className="flex justify-center">
              <button
                type="button" disabled={!open} aria-current={on ? "step" : undefined} onClick={() => !on && onStep(s)}
                className={`group/rail nums flex min-h-11 max-w-full items-center px-0.5 min-[22rem]:px-1.5 text-[0.875rem] ${on ? "cursor-default font-medium text-neige" : open ? "text-brume" : "text-neige/55"}`}
              >
                <span className={`truncate ${open && !on ? "nav-label" : ""}`}>
                  <span className="sm:hidden">{brief}</span>
                  <span className="max-sm:hidden">{said || long}</span>
                  {said && <span className="sr-only">{`, ${brief.toLowerCase()}, modifier`}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
