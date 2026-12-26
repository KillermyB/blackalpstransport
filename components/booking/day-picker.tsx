"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { addDays, addMonths, formatDate, formatMonth, maxDate, minDate, monthOf, weekday, type LocalDate } from "./dates";
import type { FieldName } from "./draft";
import { describedBy, FieldError, fieldId, Hint } from "./fields";
import { dayStatus, type Rules } from "./schedule";

const short = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."];
const TILES = 14;

type Props = {
  name: Extract<FieldName, "date" | "retourDate">;
  label: string;
  rules: Rules;
  value: string;
  onValue: (d: LocalDate) => void;
  /** Premier jour montré ; vide : le premier jour réservable */
  cursor: LocalDate | "";
  onCursor: (d: LocalDate) => void;
  error?: string;
};

/** Deux semaines sur une ligne ; les flèches et le mois mènent à toute l'année. */
export function DayPicker({ name, label, rules, value, onValue, cursor, onCursor, error }: Props) {
  // Les premiers jours trop proches ne servent à rien : la liste commence au premier jour réservable.
  let first = rules.first;
  for (let i = 0; i < 3 && dayStatus(first, rules) === "soon"; i++) first = addDays(first, 1);
  const end = maxDate(first, addDays(rules.last, 1 - TILES));
  const start = minDate(end, maxDate(first, cursor || first));
  const tiles = Array.from({ length: TILES }, (_, i) => addDays(start, i));

  const from = formatMonth(monthOf(tiles[0]));
  const to = formatMonth(monthOf(tiles[TILES - 1]));
  /** « janvier 2027 » ou « décembre et janvier » */
  const span = from === to ? from : `${from.split(" ")[0]} et ${to.split(" ")[0]}`;
  const months: string[] = [];
  for (let m = monthOf(first); m <= monthOf(rules.last); m = addMonths(m, 1)) months.push(m);

  const hint = tiles.some((d) => dayStatus(d, rules) === "full") ? "Les jours barrés sont complets pour ce véhicule." : undefined;
  const arrow = "inline-flex size-12 shrink-0 items-center justify-center rounded-control transition-colors duration-150 hover:bg-neige/10 aria-disabled:cursor-default aria-disabled:text-neige/30 aria-disabled:hover:bg-transparent";

  return (
    <div>
      <div className="mb-1 flex items-center justify-center">
        <button type="button" aria-label="Deux semaines plus tôt" aria-disabled={start <= first} onClick={() => start > first && onCursor(maxDate(first, addDays(start, -TILES)))} className={arrow}>
          <ChevronLeft aria-hidden size={20} strokeWidth={1.5} />
        </button>
        <label className="relative flex min-h-12 min-w-56 items-center justify-center gap-2 rounded-control px-3 transition-colors duration-150 hover:bg-neige/10 focus-within:outline-2 focus-within:outline-neige">
          <span className="sr-only">Mois</span>
          <span aria-hidden className="first-letter:uppercase">{span}</span>
          <ChevronDown aria-hidden size={18} strokeWidth={1.5} className="shrink-0" />
          <select
            value={monthOf(start)} onChange={(e) => onCursor(maxDate(first, `${e.target.value}-01`))}
            className="absolute inset-0 size-full cursor-pointer appearance-none text-[1rem] text-encre opacity-0"
          >
            {months.map((m) => <option key={m} value={m}>{formatMonth(m)}</option>)}
          </select>
        </label>
        <button type="button" aria-label="Deux semaines plus tard" aria-disabled={start >= end} onClick={() => start < end && onCursor(minDate(end, addDays(start, TILES)))} className={arrow}>
          <ChevronRight aria-hidden size={20} strokeWidth={1.5} />
        </button>
      </div>
      <div id={fieldId(name)} role="group" aria-label={label} aria-describedby={describedBy(name, error, hint)} className="booking-days grid grid-cols-7 gap-1 md:grid-cols-14 md:gap-1.5">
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
              // Une liste venue d'un jour lointain garde sa place après le choix.
              onClick={() => { onCursor(start); onValue(d); }}
              className={`nums flex h-14 min-w-0 flex-col items-center justify-center rounded-control border leading-none transition-colors duration-150 sm:h-16 ${
                on
                  ? "border-neige bg-neige text-encre"
                  : off
                    ? "border-transparent text-neige/55"
                    : `hover:border-neige hover:bg-neige/10 ${error ? "border-erreur-clair" : "border-neige/25"}`
              }`}
            >
              <span className={`text-[0.875rem] ${on ? "text-granit" : off ? "" : "text-brume"}`}>{short[weekday(d)]}</span>
              <span className={`mt-1.5 text-[1.3125rem] font-medium [font-stretch:112%] ${status === "full" ? "line-through" : ""}`}>{Number(d.slice(8))}</span>
            </button>
          );
        })}
      </div>
      <div className="text-center">
        <FieldError name={name}>{error}</FieldError>
        {!error && <Hint name={name}>{hint}</Hint>}
      </div>
    </div>
  );
}
