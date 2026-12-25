"use client";

import { ChevronDown } from "lucide-react";
import { bookingConfig } from "@/lib/booking/types";
import type { FieldName } from "./draft";
import { formatDate, formatTime } from "./dates";
import { FieldError, fieldId, describedBy, inputClass, Label, PhoneLink } from "./fields";
import { slotsOf, type Rules, type SlotStatus } from "./schedule";

const periods: [string, number, number][] = [["Matin", 5, 11], ["Après-midi", 12, 17], ["Soir", 18, 23], ["Nuit", 0, 4]];
const reasons: Record<SlotStatus, string> = { free: "", soon: "délai trop court", before: "avant la fin de l’aller", busy: "déjà réservé" };

type Props = { name: Extract<FieldName, "heure" | "retourHeure">; label: string; date: string; value: string; onValue: (t: string) => void; rules: Rules; error?: string };

/** L'heure dans une liste native, puis le quart d'heure en quatre gros boutons. */
export function TimePicker({ name, label, date, value, onValue, rules, error }: Props) {
  const slots = date ? slotsOf(date, rules) : [];
  const hour = value.slice(0, 2);
  const inHour = (h: string) => slots.filter((s) => s.time.startsWith(`${h}:`));
  const quarters = hour ? inHour(hour) : [];
  const soon = slots.some((s) => s.status === "soon");
  const nothingLeft = date !== "" && !slots.some((s) => s.status === "free");

  return (
    <div>
      <p className="mb-5 text-[1.0625rem] leading-snug">
        {date ? <span className="block font-medium first-letter:uppercase">{formatDate(date)}</span> : <span className="text-granit">Choisissez d’abord un jour.</span>}
      </p>

      <Label htmlFor={fieldId(name)}>{label}</Label>
      <div className="relative">
        <select
          id={fieldId(name)}
          value={hour}
          disabled={!date}
          onChange={(e) => onValue(inHour(e.target.value).find((s) => s.status === "free")!.time)}
          aria-invalid={error ? true : undefined}
          aria-describedby={describedBy(name, error)}
          className={`${inputClass} appearance-none pr-12 disabled:border-granit/40 disabled:text-granit`}
        >
          <option value="" disabled>Choisir une heure</option>
          {periods.map(([period, from, to]) => (
            <optgroup key={period} label={period}>
              {Array.from({ length: to - from + 1 }, (_, i) => String(from + i).padStart(2, "0")).map((h) => {
                const list = inHour(h);
                if (date && !list.length) return null;
                const free = list.some((s) => s.status === "free");
                return (
                  <option key={h} value={h} disabled={!free}>
                    {formatTime(`${h}:00`)}{date && !free ? `, ${reasons[list[0].status]}` : ""}
                  </option>
                );
              })}
            </optgroup>
          ))}
        </select>
        <ChevronDown aria-hidden size={20} strokeWidth={1.5} className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2" />
      </div>

      {quarters.length > 0 && (
        <fieldset className="mt-3">
          <legend className="sr-only">Quart d’heure</legend>
          <div className="grid grid-cols-4 gap-2 lg:max-xl:grid-cols-2">
            {quarters.map((s) => (
              <label key={s.time} className="relative">
                <input
                  type="radio"
                  name={`${name}-quart`}
                  value={s.time}
                  checked={s.time === value}
                  disabled={s.status !== "free" && s.time !== value}
                  onChange={() => onValue(s.time)}
                  className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                />
                <span className="nums flex h-12 items-center justify-center whitespace-nowrap rounded-control border border-granit/70 bg-white text-[1rem] font-medium transition-colors duration-150 peer-checked:border-laque peer-checked:bg-laque peer-checked:text-neige peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-encre peer-disabled:border-granit/30 peer-disabled:font-normal peer-disabled:text-granit peer-disabled:line-through">
                  {Number(s.time.slice(0, 2))}:{s.time.slice(3)}
                </span>
              </label>
            ))}
          </div>
        </fieldset>
      )}

      <FieldError name={name}>{error}</FieldError>
      {(soon || (nothingLeft && !error)) && (
        <p className="mt-4 border-t border-encre/15 pt-4 text-[1rem] leading-snug" role="status">
          {soon ? (
            <>
              {nothingLeft ? "Ce jour est trop proche pour une demande en ligne. " : ""}
              Pour partir dans moins de {bookingConfig.minNoticeHours}&nbsp;heures, appelez-nous au <PhoneLink />.
            </>
          ) : (
            <>Ce jour est complet pour ce véhicule. Choisissez un autre jour ou appelez-nous au <PhoneLink />.</>
          )}
        </p>
      )}
    </div>
  );
}
