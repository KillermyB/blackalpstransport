"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { TextLink } from "@/components/service/text-link";
import { charterHref, FIRST, hourLabel, hoursOf, LAST, moveEnd, moveStart, returnHref, STEP, steps, type Day } from "./day";

const share = (min: number) => (min - FIRST) / (LAST - FIRST);
const ticks = [5, 8, 12, 16, 20, 24].map((h) => h * 60);

function Formula({ title, text, href, action }: { title: ReactNode; text: string; href: string; action: ReactNode }) {
  return (
    <div className="day-formula">
      <h3 className="display-md">{title}</h3>
      <div className="mt-2 flex flex-col items-start gap-x-10 gap-y-2 lg:mt-0 lg:flex-row lg:items-baseline lg:justify-between">
        <p className="max-w-[46ch] text-neige/80">{text}</p>
        <TextLink href={href} className="shrink-0">{action}</TextLink>
      </div>
    </div>
  );
}

/** Le visiteur étire sa journée ; les deux formules la suivent, et leurs liens emportent ses heures. */
export function DayPlanner() {
  const [day, setDay] = useState<Day>({ start: 8 * 60, end: 17 * 60 + 30 });
  const id = useId();
  const hours = hoursOf(day);
  const ends = [
    { key: "start", label: "Départ à", value: day.start, move: moveStart, options: steps.slice(0, -4) },
    { key: "end", label: "retour à", value: day.end, move: moveEnd, options: steps.slice(4) },
  ] as const;

  return (
    <div className="mt-8 lg:mt-12" style={{ "--a": `${share(day.start) * 100}%`, "--b": `${share(day.end) * 100}%` } as CSSProperties}>
      <div role="group" aria-label="Votre journée" className="day-hours lead text-neige/80">
        {ends.map((e) => (
          <label key={e.key} htmlFor={`${id}-${e.key}`}>
            {e.label}
            <select id={`${id}-${e.key}`} value={e.value} onChange={(ev) => setDay(e.move(day, Number(ev.target.value)))} className="text-neige">
              {e.options.map((min) => <option key={min} value={min}>{hourLabel(min)}</option>)}
            </select>
          </label>
        ))}
      </div>

      <div className="mt-10 lg:mt-14">
        <Formula
          title="Aller-retour"
          text="Une seule adresse. La voiture vous dépose, repart, puis revient vous chercher."
          href={returnHref(day)}
          action="Réserver un aller-retour"
        />

        {/* Le schéma redit les heures choisies plus haut : les curseurs sont un raccourci pour la souris et le doigt. */}
        <div aria-hidden className="day">
          <div className="day-lane">
            <p className="day-road day-out"><ArrowRight size={16} strokeWidth={1.5} className="shrink-0" /></p>
            <p className="day-between text-brume"><span>Le chauffeur repart</span></p>
            <p className="day-road day-back"><ArrowLeft size={16} strokeWidth={1.5} className="shrink-0" /></p>
          </div>
          <div className="day-scale">
            {ticks.map((t) => (
              <span
                key={t} className="day-tick" style={{ left: `${share(t) * 100}%` }}
                data-near={[day.start, day.end].some((m) => Math.abs(m - t) < (t === LAST ? 210 : 120)) || undefined}
              >
                {hourLabel(t)}
              </span>
            ))}
          </div>
          <div className="day-lane">
            <p className="day-road day-out"><ArrowRight size={16} strokeWidth={1.5} className="shrink-0" /></p>
            <p className="day-between day-stays"><span>Le chauffeur attend</span></p>
            <p className="day-road day-back"><ArrowLeft size={16} strokeWidth={1.5} className="shrink-0" /></p>
          </div>
          {ends.map((e) => (
            <div key={e.key}>
              <span className="day-line" style={{ left: `var(--${e.key === "start" ? "a" : "b"})` }} />
              <input
                type="range" tabIndex={-1} min={FIRST} max={LAST} step={STEP} value={e.value} className="day-grip"
                onChange={(ev) => setDay(e.move(day, Number(ev.target.value)))}
              />
            </div>
          ))}
        </div>

        <Formula
          title={<>Mise à disposition, <span aria-live="polite" className="nums whitespace-nowrap">{hours}&nbsp;heures</span></>}
          text="Plusieurs adresses, ou une fin de journée incertaine. La voiture et le chauffeur restent avec vous."
          href={charterHref(day)}
          action={<span className="nums">Réserver {hours}&nbsp;heures</span>}
        />
      </div>
    </div>
  );
}
