"use client";

import { useId, useState, type CSSProperties } from "react";
import { ButtonLink } from "@/components/ui/button";
import { charterHref, FIRST, hourLabel, hoursOf, LAST, moveEnd, moveStart, returnHref, stayEnd, STEP, steps, type Day } from "./day";

const share = (min: number) => `${((min - FIRST) / (LAST - FIRST)) * 100}%`;
const ticks = [5, 8, 12, 16, 20, 24].map((h) => h * 60);

/** Le titre porte les deux formules ; la mise à disposition est ouverte d'abord. */
const modes = [["back", "La voiture repart,"], ["stay", "ou elle reste avec vous"]] as const;

/** Le visiteur choisit une formule dans le titre et étire sa journée ; le lien emporte ses heures. */
export function DayPlanner() {
  const [day, setDay] = useState<Day>({ start: 8 * 60, end: 18 * 60 });
  const [mode, setMode] = useState<"back" | "stay">("stay");
  const id = useId();
  const stay = mode === "stay";
  const hours = hoursOf(day);
  const until = hourLabel(stayEnd(day)).toLowerCase();
  const ends = [
    { key: "start", label: "Départ", value: day.start, move: moveStart, options: steps.slice(0, -4) },
    { key: "end", label: "Retour", value: day.end, move: moveEnd, options: steps.slice(4) },
  ] as const;
  const vars = {
    "--a": share(day.start), "--b": share(day.end), "--long": day.end - day.start, "--a-n": day.start, "--b-n": day.end, "--stay-n": Math.min(LAST, stayEnd(day)),
    // Les deux heures s'écrivent au-dessus de leur poignée, et s'écartent d'elles-mêmes quand la journée est courte.
    "--cols": `minmax(0,${day.start - FIRST}fr) minmax(max-content,${day.end - day.start}fr) minmax(0,${LAST - day.end}fr)`,
  } as CSSProperties;

  return (
    <>
      <h2 className="day-title" data-reveal>
        {modes.map(([key, label]) => (
          <button key={key} type="button" aria-pressed={mode === key} onClick={() => setMode(key)}>{label}</button>
        ))}
      </h2>
      <div className="day" data-mode={mode} style={vars}>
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

        <div aria-hidden className="day-row">
          <div className="day-bar">
            <span className="day-ride"><span>Aller</span></span>
            <span className="day-away"><span>La voiture repart</span></span>
            <span className="day-ride"><span>Retour</span></span>
            <span className="day-with"><span><span className="day-long">Elle reste avec vous </span>jusqu’à&nbsp;{until}</span></span>
          </div>
        </div>

        <div className="day-text">
          <div aria-live="polite">
            <h3 className="display-md">
              {stay ? <>Mise à disposition, <span className="nums whitespace-nowrap">{hours}&nbsp;heures<span className="sr-only">, jusqu’à {until}</span></span></> : "Aller-retour"}
            </h3>
            <p className="mt-2 max-w-[44ch] text-neige/80">
              {stay ? "Pour plusieurs adresses, ou une fin de journée incertaine." : "Pour une seule adresse."}
            </p>
          </div>
          <ButtonLink href={stay ? charterHref(day) : returnHref(day)} variant="snow">
            <span className="nums">{stay ? <>Réserver {hours}&nbsp;heures</> : "Réserver un aller-retour"}</span>
          </ButtonLink>
        </div>
      </div>
    </>
  );
}
