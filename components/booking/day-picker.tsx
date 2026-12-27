"use client";

import { ChevronDown, ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { useLang } from "@/components/site/lang";
import { addDays, addMonths, formatDate, formatDateShort, formatDayMonth, formatMonth, monthOf, weekday, type LocalDate } from "./dates";
import type { FieldName } from "./draft";
import { describedBy, FieldError, fieldId } from "./fields";
import { focusCell, moveInGrid } from "./grid-keys";
import { SHOWN_DAYS, shownDays, type Rules } from "./schedule";

const short = { fr: ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."], en: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"] };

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
  const { lang, t } = useLang();
  const { first, start, end, within, days } = shownDays(rules, cursor);
  const from = formatMonth(monthOf(start), lang);
  const to = formatMonth(monthOf(days[SHOWN_DAYS - 1].date), lang);
  /** « janvier 2027 » ou « décembre et janvier » */
  const span = from === to ? from : `${from.split(" ")[0]} ${t("et", "and")} ${to.split(" ")[0]}`;
  const months: string[] = [];
  for (let m = monthOf(first); m <= monthOf(rules.last); m = addMonths(m, 1)) months.push(m);

  const grid = useRef<HTMLDivElement>(null);
  /** Les jours montrés, dits à voix haute quand ils changent */
  const [told, setTold] = useState("");
  const show = (day: LocalDate) => {
    const next = within(day);
    if (next === start) return false;
    onCursor(next);
    const until = addDays(next, SHOWN_DAYS - 1);
    const opening = monthOf(next) === monthOf(until) ? Number(next.slice(8)) : formatDayMonth(next, lang);
    const closing = formatDate(until, lang).replace(/^\S+ /, "");
    setTold(t(`Du ${opening} au ${closing}`, `${opening} to ${closing}`));
    return true;
  };
  /** Au bout de la rangée, la flèche du clavier continue dans les deux semaines voisines. */
  const entering = useRef<"first" | "last" | null>(null);
  useEffect(() => {
    if (entering.current) focusCell(grid.current, entering.current);
    entering.current = null;
  }, [start]);

  // Un seul arrêt de tabulation : le jour choisi, sinon le premier libre.
  const stop = (days.find((d) => d.date === value && d.status === "free") ?? days.find((d) => d.status === "free"))?.date;
  const arrow = "inline-flex size-12 shrink-0 [@media(max-height:46rem)]:size-11 items-center justify-center rounded-control transition-colors duration-150 hover:bg-neige/10 focus-visible:outline-neige aria-disabled:cursor-default aria-disabled:text-neige/30 aria-disabled:hover:bg-transparent";

  return (
    <div>
      <div className="mb-1 flex items-center justify-center">
        <button type="button" aria-label={t("Deux semaines plus tôt", "Two weeks earlier")} aria-disabled={start <= first} onClick={() => show(addDays(start, -SHOWN_DAYS))} className={arrow}>
          <ChevronLeft aria-hidden size={20} strokeWidth={1.5} />
        </button>
        <label className="relative flex min-h-12 min-w-56 [@media(max-height:46rem)]:min-h-11 items-center justify-center gap-2 rounded-control px-3 transition-colors duration-150 hover:bg-neige/10 focus-within:outline-2 focus-within:outline-neige">
          <span className="sr-only">{t("Mois", "Month")}</span>
          <span aria-hidden className="first-letter:uppercase">{span}</span>
          <ChevronDown aria-hidden size={18} strokeWidth={1.5} className="shrink-0" />
          <select
            value={monthOf(start)} onChange={(e) => show(`${e.target.value}-01`)}
            className="absolute inset-0 size-full cursor-pointer appearance-none text-[1rem] text-encre opacity-0"
          >
            {months.map((m) => <option key={m} value={m}>{formatMonth(m, lang)}</option>)}
          </select>
        </label>
        <button type="button" aria-label={t("Deux semaines plus tard", "Two weeks later")} aria-disabled={start >= end} onClick={() => show(addDays(start, SHOWN_DAYS))} className={arrow}>
          <ChevronRight aria-hidden size={20} strokeWidth={1.5} />
        </button>
      </div>
      <p role="status" className="sr-only">{told}</p>
      <div
        ref={grid} id={fieldId(name)} role="group" aria-label={label} aria-describedby={describedBy(name, error)}
        onKeyDown={(e) => {
          const out = moveInGrid(e);
          if (out && show(addDays(start, out * SHOWN_DAYS))) entering.current = out > 0 ? "first" : "last";
        }}
        className="booking-days grid grid-cols-7 gap-1 md:grid-cols-14 md:gap-1.5"
      >
        {days.map(({ date: d, status }) => {
          const on = d === value;
          const off = status !== "free";
          return (
            <button
              key={d}
              type="button"
              tabIndex={d === stop ? 0 : -1}
              aria-pressed={on}
              // Commence par ce qui est écrit sur la case, pour la commande vocale.
              aria-label={`${formatDateShort(d, lang).replace("1er", "1")} ${d.slice(0, 4)}${status === "full" ? t(", complet", ", full") : ""}`}
              disabled={off}
              // Une liste venue d'un jour lointain garde sa place après le choix.
              onClick={() => { onCursor(start); onValue(d); }}
              className={`nums flex h-14 min-w-0 flex-col items-center justify-center rounded-control border leading-none transition-colors duration-150 focus-visible:outline-neige focus-visible:outline-offset-2 sm:h-16 ${
                on
                  ? "border-neige bg-neige text-encre"
                  : off
                    ? "border-transparent text-neige/55"
                    : `hover:border-neige hover:bg-neige/10 ${error ? "border-erreur-clair" : "border-neige/25"}`
              }`}
            >
              <span className={`text-[0.875rem] ${on ? "text-granit" : off ? "" : "text-brume"}`}>{short[lang][weekday(d)]}</span>
              <span className={`mt-1.5 text-[1.3125rem] font-medium [font-stretch:112%] ${status === "full" ? "line-through" : ""}`}>{Number(d.slice(8))}</span>
            </button>
          );
        })}
      </div>
      <div className="text-center"><FieldError name={name}>{error}</FieldError></div>
    </div>
  );
}
