"use client";

import { CalendarDays, List } from "lucide-react";
import { useState } from "react";
import { Calendar } from "./calendar";
import { addDays, formatDate, formatMonth, maxDate, minDate, monthOf, weekday, type LocalDate } from "./dates";
import type { FieldName } from "./draft";
import { describedBy, FieldError, fieldId } from "./fields";
import { dayStatus, type Rules } from "./schedule";

const short = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const TILES = 14;

type Props = {
  name: Extract<FieldName, "date" | "retourDate">;
  title: string;
  label: string;
  rules: Rules;
  today: LocalDate;
  value: string;
  onValue: (d: LocalDate) => void;
  cursor: LocalDate;
  onCursor: (d: LocalDate) => void;
  error?: string;
  note?: string;
};

/** Deux semaines en un coup d'œil, une touche par jour ; le calendrier complet reste à portée. */
export function DayPicker({ name, title, label, rules, today, value, onValue, cursor, onCursor, error, note }: Props) {
  // Les premiers jours trop proches ne servent à rien : la liste commence au premier jour réservable.
  let first = rules.first;
  for (let i = 0; i < 3 && dayStatus(first, rules) === "soon"; i++) first = addDays(first, 1);
  const tiles = Array.from({ length: TILES }, (_, i) => addDays(first, i));
  // Un jour choisi puis dépassé (retour avant l'aller) laisse les deux semaines affichées.
  const beyond = value >= rules.first && !tiles.includes(value);
  const [wide, setWide] = useState(false);
  const calendar = wide || beyond;
  const from = formatMonth(monthOf(tiles[0]));
  const to = formatMonth(monthOf(tiles[TILES - 1]));
  /** « janvier 2027 » ou « décembre et janvier » */
  const span = from === to ? from : `${from.split(" ")[0]} et ${to.split(" ")[0]}`;

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-x-4 sm:items-center">
        <h2 className="display-md">{title} {!calendar && <span className="text-granit max-sm:mt-0.5 max-sm:block max-sm:text-[1.0625rem] max-sm:font-normal max-sm:tracking-normal max-sm:[font-stretch:100%]">{span}</span>}</h2>
        {!beyond && (
          <button type="button" onClick={() => setWide(!wide)} className="-mr-2 inline-flex min-h-12 shrink-0 max-sm:-mb-2 items-center gap-2 rounded-control px-2 underline decoration-encre/30 underline-offset-4 transition-colors duration-150 hover:decoration-encre active:bg-encre/6">
            {calendar ? <List aria-hidden size={18} strokeWidth={1.5} /> : <CalendarDays aria-hidden size={18} strokeWidth={1.5} />}
            {calendar ? "Deux semaines" : "Calendrier"}
          </button>
        )}
      </div>
      {calendar ? (
        <Calendar
          id={fieldId(name)} label={label} rules={rules} today={today} value={value}
          // Le calendrier reste ouvert après un choix, sinon le clavier perdrait sa place.
          onValue={(d) => { setWide(true); onValue(d); }} cursor={minDate(rules.last, maxDate(rules.first, cursor))} onCursor={onCursor}
          invalid={!!error} describedBy={describedBy(name, error)}
        />
      ) : (
        <div id={fieldId(name)} role="group" aria-label={label} aria-describedby={describedBy(name, error)} className="grid grid-cols-7 gap-1 sm:gap-2">
          {tiles.map((d) => {
            const status = dayStatus(d, rules);
            const on = d === value;
            const off = status !== "free";
            return (
              <button
                key={d}
                type="button"
                aria-pressed={on}
                aria-label={formatDate(d) + (status === "full" ? ", complet" : "")}
                disabled={off}
                onClick={() => { onCursor(d); onValue(d); }}
                className={`nums flex h-16 min-w-0 flex-col items-center justify-center rounded-control border leading-none transition-colors duration-150 sm:h-18 ${
                  on
                    ? "border-laque bg-laque text-neige"
                    : off
                      ? "border-transparent text-granit"
                      : `bg-white hover:border-encre ${error ? "border-erreur" : "border-granit/35"}`
                }`}
              >
                <span className={`text-[0.9375rem] ${on ? "text-brume" : "text-granit"}`}>{short[weekday(d)]}</span>
                <span className={`mt-1.5 text-[1.375rem] font-medium [font-stretch:112%] ${status === "full" ? "line-through" : ""}`}>{Number(d.slice(8))}</span>
              </button>
            );
          })}
        </div>
      )}
      <FieldError name={name}>{error}</FieldError>
      {note && <p role="status" className="small mt-3 text-granit">{note}</p>}
    </div>
  );
}
