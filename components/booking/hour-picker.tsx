"use client";

import { useEffect, useRef } from "react";
import { bookingConfig } from "@/lib/booking/config";
import type { FieldName } from "./draft";
import { formatTime } from "./dates";
import { describedBy, FieldError, fieldId, PhoneLink } from "./fields";
import { slotsOf, type Rules } from "./schedule";

const periods: [string, number][] = [["Matin", 6], ["Après-midi", 12], ["Soir", 18], ["Nuit", 0]];

type Props = {
  name: Extract<FieldName, "heure" | "retourHeure">;
  label: string;
  date: string;
  value: string;
  onValue: (t: string) => void;
  rules: Rules;
  error?: string;
};

/** Une touche pour l'heure pleine, une seconde seulement si le quart d'heure compte. */
export function HourPicker({ name, label, date, value, onValue, rules, error }: Props) {
  // Petit écran : les quarts d'heure, juste dessous, remontent au-dessus de la barre dès qu'une heure est choisie.
  const below = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  useEffect(() => {
    if (picked.current) below.current?.scrollIntoView({ block: "nearest" });
    picked.current = false;
  }, [value]);

  const slots = date ? slotsOf(date, rules) : [];
  const hour = value.slice(0, 2);
  const inHour = (h: string) => slots.filter((s) => s.time.startsWith(`${h}:`));
  const quarters = date && hour ? inHour(hour) : ["00", "15", "30", "45"].map((m) => ({ time: `${hour}:${m}`, status: "free" as const }));
  const soon = slots.some((s) => s.status === "soon");
  const full = date !== "" && !slots.some((s) => s.status === "free");

  return (
    <div>
      <div id={fieldId(name)} role="group" aria-label={label} aria-describedby={describedBy(name, error)} className="grid gap-1 md:grid-cols-2 md:gap-x-4 md:gap-y-1.5">
        {periods.map(([period, from]) => (
          <div key={period} role="group" aria-label={period} className="grid grid-cols-6 gap-1 md:gap-1.5">
            {Array.from({ length: 6 }, (_, i) => String(from + i).padStart(2, "0")).map((h) => {
              const start = date ? inHour(h).find((s) => s.status === "free")?.time : `${h}:00`;
              const on = h === hour;
              return (
                <button
                  key={h}
                  type="button"
                  aria-pressed={on}
                  aria-label={formatTime(`${h}:00`)}
                  disabled={!start && !on}
                  onClick={() => { if (!start || on) return; picked.current = true; onValue(start); }}
                  className={`nums h-10 sm:h-11 whitespace-nowrap rounded-control border transition-colors duration-150 disabled:border-transparent disabled:text-neige/55 disabled:line-through ${
                    on ? "border-neige bg-neige font-medium text-encre" : `enabled:hover:border-neige enabled:hover:bg-neige/10 ${error ? "border-erreur-clair" : "border-neige/25"}`
                  }`}
                >
                  {Number(h)}&nbsp;h
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {/* Hauteur gardée : rien ne bouge quand les quarts d'heure arrivent. */}
      <div ref={below} className="mt-2 min-h-11">
        {hour && (
          <fieldset className="booking-quarters mx-auto max-w-[24rem]">
            <legend className="sr-only">Quart d’heure</legend>
            <div className="grid grid-cols-4">
              {quarters.map((s) => (
                <label key={s.time} className="relative">
                  <input
                    type="radio" name={`${name}-quart`} value={s.time} checked={s.time === value}
                    disabled={s.status !== "free" && s.time !== value} onChange={() => onValue(s.time)}
                    className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                  />
                  <span className="nums flex h-11 items-center justify-center border-b-2 border-transparent text-brume transition-colors duration-150 peer-checked:border-neige peer-checked:font-medium peer-checked:text-neige peer-hover:text-neige peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-neige peer-disabled:line-through">
                    {Number(s.time.slice(0, 2))}:{s.time.slice(3)}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
        )}
      </div>

      <div className="text-center"><FieldError name={name}>{error}</FieldError></div>
      {(soon || (full && !error)) && (
        <p className="small mt-2 text-center text-brume" role="status">
          {soon ? (
            <>Pour partir dans moins de {bookingConfig.minNoticeHours}&nbsp;heures, appelez-nous au <PhoneLink className="text-neige" />.</>
          ) : (
            <>Ce jour est complet pour ce véhicule. Choisissez un autre jour ou appelez-nous au <PhoneLink className="text-neige" />.</>
          )}
        </p>
      )}
    </div>
  );
}
