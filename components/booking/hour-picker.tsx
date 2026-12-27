"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLang } from "@/components/site/lang";
import { bookingConfig } from "@/lib/booking/config";
import type { FieldName } from "./draft";
import { formatTime, nightNote } from "./dates";
import { describedBy, FieldError, fieldId, PhoneLink } from "./fields";
import { moveInGrid } from "./grid-keys";
import { slotsOf, type Rules } from "./schedule";

/** Dans l'ordre du calendrier : la nuit du samedi, c'est celle qui précède samedi matin. */
const periods: [string, string, number][] = [["Nuit", "Night", 0], ["Matin", "Morning", 6], ["Après-midi", "Afternoon", 12], ["Soir", "Evening", 18]];
const hours = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));

type Props = {
  name: Extract<FieldName, "heure" | "retourHeure">;
  label: string;
  date: string;
  value: string;
  onValue: (t: string) => void;
  rules: Rules;
  error?: string;
  /** Réglage posé à côté des quarts d'heure */
  beside?: ReactNode;
  /** Même heure le lendemain, si elle est libre */
  onNextNight?: () => void;
  /** Ce qu'il faut savoir, quand rien de plus pressé n'occupe la ligne */
  note?: ReactNode;
};

/** Une touche pour l'heure pleine, une seconde seulement si le quart d'heure compte. */
export function HourPicker({ name, label, date, value, onValue, rules, error, beside, onNextNight, note }: Props) {
  const { lang, t } = useLang();
  // Petit écran : les quarts d'heure, juste dessous, remontent au-dessus de la barre dès qu'une heure est choisie.
  const below = useRef<HTMLDivElement>(null);
  const picked = useRef(false);
  useEffect(() => {
    const el = picked.current ? below.current : null;
    picked.current = false;
    // Rien ne bouge tant que la barre du bas ne cache pas la ligne.
    const bar = el?.closest("form")?.querySelector(".booking-bar")?.getBoundingClientRect().top ?? Infinity;
    if (el && el.getBoundingClientRect().bottom > Math.min(bar, window.innerHeight)) el.scrollIntoView({ block: "nearest" });
  }, [value]);
  const [told, setTold] = useState("");

  const slots = date ? slotsOf(date, rules) : [];
  const hour = value.slice(0, 2);
  const inHour = (h: string) => slots.filter((s) => s.time.startsWith(`${h}:`));
  /** Heure retenue en touchant une case : l'heure pleine, sinon le premier quart d'heure libre */
  const starts = Object.fromEntries(hours.map((h) => [h, date ? inHour(h).find((s) => s.status === "free")?.time : `${h}:00`]));
  const quarters = date && hour ? inHour(hour) : ["00", "15", "30", "45"].map((m) => ({ time: `${hour}:${m}`, status: "free" as const }));
  const soon = slots.some((s) => s.status === "soon");
  const full = date !== "" && !slots.some((s) => s.status === "free");
  const night = nightNote(date, value, lang);
  // Un seul arrêt de tabulation : l'heure choisie, sinon la première libre de la journée.
  const stop = hour || hours.find((h) => h >= "06" && starts[h]) || hours.find((h) => starts[h]);

  const pick = (h: string) => {
    const start = starts[h];
    if (!start || h === hour) return;
    picked.current = true;
    setTold(start.endsWith(":00") ? "" : t(`${formatTime(`${h}:00`)} n’est pas libre, heure retenue\u00A0: ${formatTime(start)}`, `${h}:00 is not available, time chosen: ${start}`));
    onValue(start);
  };

  return (
    <div>
      <div
        id={fieldId(name)} role="group" aria-label={label} aria-describedby={describedBy(name, error)} onKeyDown={(e) => void moveInGrid(e)}
        className="grid gap-1 md:grid-cols-2 md:gap-x-4 md:gap-y-1.5"
      >
        {periods.map(([period, english, from]) => (
          <div key={period} role="group" aria-label={t(period, english)} className="grid grid-cols-6 gap-1 md:gap-1.5">
            {hours.slice(from, from + 6).map((h) => {
              const on = h === hour;
              return (
                <button
                  key={h}
                  type="button"
                  tabIndex={h === stop ? 0 : -1}
                  aria-pressed={on}
                  disabled={!starts[h] && !on}
                  onClick={() => pick(h)}
                  className={`nums h-10 sm:h-11 whitespace-nowrap rounded-control border transition-colors duration-150 focus-visible:outline-neige focus-visible:outline-offset-2 disabled:border-transparent disabled:text-neige/55 disabled:line-through ${
                    on ? "border-neige bg-neige font-medium text-encre" : `enabled:hover:border-neige enabled:hover:bg-neige/10 ${error ? "border-erreur-clair" : "border-neige/25"}`
                  }`}
                >
                  {t(`${Number(h)}\u00A0h`, `${h}:00`)}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p role="status" className="sr-only">{told}</p>

      {/* Hauteur gardée : rien ne bouge quand les quarts d'heure arrivent. */}
      <div ref={below} className="scroll-mb-2">
        <div className={`mt-2 ${beside ? "gap-x-8 md:flex md:items-center md:justify-center" : ""}`}>
          <div className={`min-h-11 ${beside ? "md:w-[24rem]" : ""}`}>
            {hour && (
              <fieldset className="booking-quarters mx-auto max-w-[24rem]">
                <legend className="sr-only">{t("Quart d’heure", "Quarter hour")}</legend>
                <div className="grid grid-cols-4">
                  {quarters.map((s) => (
                    <label key={s.time} className="relative">
                      <input
                        type="radio" name={`${name}-quart`} value={s.time} checked={s.time === value}
                        disabled={s.status !== "free" && s.time !== value} onChange={() => { setTold(""); onValue(s.time); }}
                        className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                      />
                      <span className="nums flex h-11 items-center justify-center border-b-2 border-transparent text-brume transition-colors duration-150 peer-checked:border-neige peer-checked:font-medium peer-checked:text-neige peer-hover:text-neige peer-focus-visible:outline-2 peer-focus-visible:-outline-offset-2 peer-focus-visible:outline-neige peer-disabled:line-through">
                        {formatTime(s.time, lang)}
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>
            )}
          </div>
          {/* Au milieu tant que l'heure manque, il laisse ensuite la place aux quarts d'heure. */}
          {beside && (
            <div className={`mx-auto w-72 transition-transform duration-[260ms] ease-route max-md:mt-3 motion-reduce:transition-none md:mx-0 ${hour ? "" : "md:-translate-x-[13rem]"}`}>{beside}</div>
          )}
        </div>

        {/* Une heure choisie puis refusée : le visiteur n'a rien fait pour l'apprendre. */}
        <div className="text-center"><FieldError name={name} alert={!!value}>{error}</FieldError></div>
        {/* Une seule ligne d'aide, à sa place gardée elle aussi : la plus utile l'emporte. */}
        <div role="status" className={`small mt-2 text-center text-brume ${error ? "empty:hidden" : "sm:min-h-lh"}`}>
          {night && !error ? (
            <>
              {t(night.replace("dans la nuit", "Nuit"), night.replace("the night", "Night"))}.{" "}
              {onNextNight && (
                <button type="button" onClick={onNextNight} className="-my-3 py-3 text-neige underline underline-offset-4 hover:no-underline">{t("Plutôt la suivante", "Make it the next one")}</button>
              )}
            </>
          ) : soon ? (
            <>{t("Pour partir dans moins de", "To leave in less than")} {bookingConfig.minNoticeHours}&nbsp;{t("heures, appelez-nous au", "hours, call us on")} <PhoneLink className="text-neige" />.</>
          ) : full && !error ? (
            <>{t("Ce jour est complet. Choisissez un autre jour ou appelez-nous au", "This day is full. Choose another day or call us on")} <PhoneLink className="text-neige" />.</>
          ) : (
            !error && note
          )}
        </div>
      </div>
    </div>
  );
}
