"use client";

import { bookingConfig } from "@/lib/booking/config";
import type { FieldName } from "./draft";
import { formatTime } from "./dates";
import { describedBy, FieldError, fieldId, PhoneLink } from "./fields";
import { slotsOf, type Rules } from "./schedule";

const periods: [string, number][] = [["Matin", 6], ["Après-midi", 12], ["Soir", 18], ["Nuit", 0]];

type Props = {
  name: Extract<FieldName, "heure" | "retourHeure">;
  title: string;
  date: string;
  value: string;
  onValue: (t: string) => void;
  rules: Rules;
  error?: string;
};

/** Une touche pour l'heure pleine, une seconde seulement si le quart d'heure compte. */
export function HourPicker({ name, title, date, value, onValue, rules, error }: Props) {
  const slots = date ? slotsOf(date, rules) : [];
  const hour = value.slice(0, 2);
  const inHour = (h: string) => slots.filter((s) => s.time.startsWith(`${h}:`));
  const quarters = date && hour ? inHour(hour) : ["00", "15", "30", "45"].map((m) => ({ time: `${hour}:${m}`, status: "free" as const }));
  const soon = slots.some((s) => s.status === "soon");
  const full = date !== "" && !slots.some((s) => s.status === "free");

  return (
    <div>
      <h2 id={`${fieldId(name)}-titre`} className="display-md mb-4">{title}</h2>
      <div id={fieldId(name)} role="group" aria-labelledby={`${fieldId(name)}-titre`} aria-describedby={describedBy(name, error)} className="grid gap-1 sm:gap-2">
        {periods.map(([period, from]) => (
          <div key={period} role="group" aria-label={period} className="grid grid-cols-6 items-center gap-1 sm:grid-cols-[6.5rem_repeat(6,1fr)] sm:gap-2">
            <span aria-hidden className="text-granit max-sm:sr-only">{period}</span>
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
                  onClick={() => start && !on && onValue(start)}
                  className={`nums h-12 whitespace-nowrap rounded-control border text-[1.0625rem] font-medium transition-colors duration-150 disabled:border-transparent disabled:font-normal disabled:text-granit disabled:line-through ${
                    on ? "border-laque bg-laque text-neige" : `bg-white enabled:hover:border-encre ${error ? "border-erreur" : "border-granit/35"} disabled:bg-transparent`
                  }`}
                >
                  {Number(h)}&nbsp;h
                </button>
              );
            })}
          </div>
        ))}
      </div>

      {hour && (
        <fieldset className="mt-4 sm:pl-[7rem]">
          <legend className="sr-only">Quart d’heure</legend>
          <div className="grid grid-cols-4 border-y border-encre/15">
            {quarters.map((s) => (
              <label key={s.time} className="relative">
                <input
                  type="radio" name={`${name}-quart`} value={s.time} checked={s.time === value}
                  disabled={s.status !== "free" && s.time !== value} onChange={() => onValue(s.time)}
                  className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                />
                <span className="nums flex h-12 items-center justify-center text-granit transition-colors duration-150 peer-checked:font-medium peer-checked:text-encre peer-checked:shadow-[inset_0_-2px_0_var(--color-encre)] peer-hover:text-encre peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-encre peer-disabled:line-through">
                  {Number(s.time.slice(0, 2))}:{s.time.slice(3)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <FieldError name={name}>{error}</FieldError>
      {(soon || (full && !error)) && (
        <p className="mt-4 leading-snug" role="status">
          {soon ? (
            <>Pour partir dans moins de {bookingConfig.minNoticeHours}&nbsp;heures, appelez-nous au <PhoneLink />.</>
          ) : (
            <>Ce jour est complet pour ce véhicule. Choisissez un autre jour ou appelez-nous au <PhoneLink />.</>
          )}
        </p>
      )}
    </div>
  );
}
