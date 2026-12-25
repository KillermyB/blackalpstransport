"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, type KeyboardEvent } from "react";
import {
  addDays, addMonths, formatDate, formatMonth, maxDate, minDate, monthOf, monthWeeks, shiftMonths, weekday, type LocalDate,
} from "./dates";
import { dayStatus, type Rules } from "./schedule";

const days = [["lun.", "lundi"], ["mar.", "mardi"], ["mer.", "mercredi"], ["jeu.", "jeudi"], ["ven.", "vendredi"], ["sam.", "samedi"], ["dim.", "dimanche"]];

type Props = {
  id: string;
  label: string;
  rules: Rules;
  today: LocalDate;
  value: string;
  onValue: (d: LocalDate) => void;
  /** Jour atteint par les flèches ; fixe aussi le mois affiché */
  cursor: LocalDate;
  onCursor: (d: LocalDate) => void;
  invalid?: boolean;
  describedBy?: string;
};

/** Calendrier d'un mois, au clavier comme une grille ARIA de choix de date. */
export function Calendar({ id, label, rules, today, value, onValue, cursor, onCursor, invalid, describedBy }: Props) {
  const month = monthOf(cursor);
  const cell = useRef<HTMLTableCellElement>(null);
  const moveFocus = useRef(false);
  const clamp = (d: LocalDate) => maxDate(rules.first, minDate(rules.last, d));

  useEffect(() => {
    if (!moveFocus.current) return;
    moveFocus.current = false;
    cell.current?.focus();
  }, [cursor]);

  const pick = (d: LocalDate) => {
    const status = dayStatus(d, rules);
    if (status === "out") return;
    onCursor(d);
    if (status !== "full") onValue(d);
  };

  const onKeyDown = (e: KeyboardEvent<HTMLTableCellElement>, d: LocalDate) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      pick(d);
      return;
    }
    const target: Record<string, () => LocalDate> = {
      ArrowLeft: () => addDays(d, -1),
      ArrowRight: () => addDays(d, 1),
      ArrowUp: () => addDays(d, -7),
      ArrowDown: () => addDays(d, 7),
      Home: () => addDays(d, -weekday(d)),
      End: () => addDays(d, 6 - weekday(d)),
      PageUp: () => shiftMonths(d, e.shiftKey ? -12 : -1),
      PageDown: () => shiftMonths(d, e.shiftKey ? 12 : 1),
    };
    if (!target[e.key] || e.altKey || e.ctrlKey || e.metaKey) return;
    e.preventDefault();
    const next = clamp(target[e.key]());
    if (next === cursor) return;
    moveFocus.current = true;
    onCursor(next);
  };

  const arrow = (delta: -1 | 1) => {
    const goal = addMonths(month, delta);
    const off = goal < monthOf(rules.first) || goal > monthOf(rules.last);
    const Icon = delta < 0 ? ChevronLeft : ChevronRight;
    return (
      <button
        type="button"
        aria-label={delta < 0 ? "Mois précédent" : "Mois suivant"}
        aria-disabled={off}
        onClick={() => !off && onCursor(clamp(shiftMonths(cursor, delta)))}
        className="inline-flex size-12 items-center justify-center rounded-control transition-colors duration-150 hover:bg-encre/6 aria-disabled:cursor-default aria-disabled:text-granit/45 aria-disabled:hover:bg-transparent"
      >
        <Icon aria-hidden size={20} strokeWidth={1.5} />
      </button>
    );
  };

  return (
    <div className={`rounded-card border bg-white p-2 sm:p-4 ${invalid ? "border-erreur" : "border-granit/40"}`}>
      <div className="flex items-center justify-between">
        {arrow(-1)}
        <p id={`${id}-mois`} aria-live="polite" className="text-[1.125rem] font-medium">
          <span className="inline-block first-letter:uppercase">{formatMonth(month)}</span>
        </p>
        {arrow(1)}
      </div>
      <table id={id} role="grid" aria-label={`${label}, ${formatMonth(month)}`} aria-describedby={describedBy} className="mt-1 w-full table-fixed border-separate border-spacing-0.5">
        <thead>
          <tr>
            {days.map(([short, long]) => (
              <th key={long} scope="col" abbr={long} className="h-9 text-[0.9375rem] font-normal text-granit">{short}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {monthWeeks(month).map((week, i) => (
            <tr key={i}>
              {week.map((d, j) => {
                if (!d) return <td key={j} />;
                const status = dayStatus(d, rules);
                const selected = d === value;
                const dead = status === "out" || status === "full";
                return (
                  <td
                    key={d}
                    ref={d === cursor ? cell : undefined}
                    role="gridcell"
                    tabIndex={d === cursor ? 0 : -1}
                    data-date={d}
                    aria-selected={selected}
                    aria-disabled={dead || undefined}
                    aria-current={d === today ? "date" : undefined}
                    aria-label={formatDate(d) + (status === "full" ? ", complet" : "")}
                    onClick={() => pick(d)}
                    onKeyDown={(e) => onKeyDown(e, d)}
                    className={`nums h-12 select-none rounded-control text-center align-middle text-[1.0625rem] transition-colors duration-150 focus-visible:rounded-control focus-visible:outline-offset-1 sm:h-13 ${
                      selected
                        ? "cursor-pointer bg-laque font-medium text-neige outline-encre"
                        : status === "out"
                          ? "text-granit/50"
                          : status === "full"
                            ? "cursor-not-allowed text-granit line-through"
                            : "cursor-pointer font-medium hover:bg-givre"
                    }`}
                  >
                    <span className={d === today ? "underline decoration-2 underline-offset-[6px]" : ""}>{Number(d.slice(8))}</span>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
