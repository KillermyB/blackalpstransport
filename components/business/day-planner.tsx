"use client";

import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { useId, useState, type CSSProperties, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import { charterHref, FIRST, hourLabel, hoursOf, LAST, moveEnd, moveStart, returnHref, STEP, steps, type Day } from "./day";

const share = (min: number) => `${((min - FIRST) / (LAST - FIRST)) * 100}%`;
const ticks = [5, 8, 12, 16, 20, 24].map((h) => h * 60);

/** Une formule : ce que fait la voiture entre les deux heures, puis de quoi réserver. */
function Formula({ name, bar, title, text, href, action }: {
  name: "back" | "stay"; bar: ReactNode; title: ReactNode; text: string; href: string; action: ReactNode;
}) {
  return (
    <div className="day-formula" data-formula={name}>
      {/* Le schéma redit les heures choisies : à la souris, il mène aussi à la réservation. */}
      <div aria-hidden className="day-row">
        <Link href={href} prefetch={false} tabIndex={-1} draggable={false} className="day-bar">{bar}</Link>
      </div>
      <div className="day-text">
        <h3 className="display-md">{title}</h3>
        <p className="mt-2 max-w-[44ch] text-neige/80">{text}</p>
        <ButtonLink href={href} variant="ghost" className="mt-5">
          {action} <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
        </ButtonLink>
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
    { key: "start", label: "Départ", value: day.start, move: moveStart, options: steps.slice(0, -4) },
    { key: "end", label: "Retour", value: day.end, move: moveEnd, options: steps.slice(4) },
  ] as const;
  const vars = {
    "--a": share(day.start), "--b": share(day.end), "--long": day.end - day.start,
    // Les deux heures s'écrivent au-dessus de leur poignée, et s'écartent d'elles-mêmes quand la journée est courte.
    "--cols": `minmax(0,${day.start - FIRST}fr) minmax(max-content,${day.end - day.start}fr) minmax(0,${LAST - day.end}fr)`,
  } as CSSProperties;

  return (
    <div className="day" style={vars}>
      <div role="group" aria-label="Votre journée" className="day-hours">
        <div>
          {ends.map((e) => (
            <label key={e.key} htmlFor={`${id}-${e.key}`}>
              {e.label}
              <select id={`${id}-${e.key}`} value={e.value} onChange={(ev) => setDay(e.move(day, Number(ev.target.value)))}>
                {e.options.map((min) => <option key={min} value={min}>{hourLabel(min)}</option>)}
              </select>
            </label>
          ))}
        </div>
      </div>

      {/* Les curseurs doublent les deux listes : un raccourci pour la souris et le doigt. */}
      <div aria-hidden className="day-scale">
        <span className="day-span" />
        {ends.map((e) => (
          <input
            key={e.key} type="range" tabIndex={-1} min={FIRST} max={LAST} step={STEP} value={e.value} className="day-grip"
            onChange={(ev) => setDay(e.move(day, Number(ev.target.value)))}
          />
        ))}
        {ticks.map((t) => (
          <span key={t} className="day-tick" style={{ left: share(t) }}>{hourLabel(t)}</span>
        ))}
      </div>

      <div className="day-formulas">
        <Formula
          name="back"
          bar={<><span className="day-ride"><span>Aller</span></span><span className="day-away"><span>La voiture repart</span></span><span className="day-ride"><span>Retour</span></span></>}
          title="Aller-retour"
          text="Une seule adresse. La voiture vous dépose, repart, puis revient vous chercher."
          href={returnHref(day)}
          action="Réserver un aller-retour"
        />
        <Formula
          name="stay"
          bar={<span className="day-with"><span>Elle reste avec vous</span></span>}
          title={<>Mise à disposition, <span aria-live="polite" className="nums whitespace-nowrap">{hours}&nbsp;heures</span></>}
          text="Plusieurs adresses, ou une fin de journée incertaine. La voiture et le chauffeur restent avec vous."
          href={charterHref(day)}
          action={<span className="nums">Réserver {hours}&nbsp;heures</span>}
        />
      </div>
    </div>
  );
}
