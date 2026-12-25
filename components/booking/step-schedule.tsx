"use client";

import { Check } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { fleet, type VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import { Calendar } from "./calendar";
import { fromZurich, maxDate, minDate, monthOf, monthWeeks, toZurich, type LocalDate, type Range } from "./dates";
import { vehicleIssue, type Draft, type Errors } from "./draft";
import { describedBy, errorId, FieldError, fieldId } from "./fields";
import { dayStatus, outboundRules, returnRules, slotStatus, type Rules } from "./schedule";
import { TimePicker } from "./time-picker";

const portraits: Record<VehicleId, PhotoName> = {
  "classe-s": "s-face",
  "classe-v": "v-automne-face",
  sprinter: "sprinter-coteaux",
  pmr: "pmr-rampe",
};

type Props = {
  draft: Draft;
  errors: Errors;
  onChange: (patch: Partial<Draft>) => void;
  now: number;
  busy: readonly Range[];
  agenda: "idle" | "loading" | "live" | "off";
  cursor: LocalDate;
  onCursor: (d: LocalDate) => void;
  /** Jour affiché dans le calendrier du retour ; vide tant que le visiteur ne l'a pas parcouru */
  returnCursor: LocalDate | "";
  onReturnCursor: (d: LocalDate) => void;
};

/** Garde l'heure choisie si elle est encore libre le nouveau jour. */
const keepTime = (date: LocalDate, time: string, rules: Rules) => {
  const ms = time ? fromZurich(date, time) : null;
  return ms !== null && slotStatus(ms, rules) === "free" ? time : "";
};

export function StepSchedule({ draft: d, errors, onChange, now, busy, agenda, cursor, onCursor, returnCursor, onReturnCursor }: Props) {
  const outbound = outboundRules(d, now, busy);
  const back = d.type === "aller-retour" ? returnRules(d, now, busy) : null;
  const today = toZurich(now).date;
  const shownReturn = back ? minDate(back.last, maxDate(back.first, returnCursor || d.date)) : "";

  return (
    <div className="grid gap-12">
      <fieldset id={fieldId("vehicule")} aria-describedby={describedBy("vehicule", errors.vehicule)}>
        <legend className="mb-3 text-[1.1875rem] font-medium leading-snug">Votre véhicule</legend>
        <div className="grid gap-2.5 sm:grid-cols-4 sm:gap-3">
          {fleet.map((v) => {
            const issue = vehicleIssue(v, d);
            const selected = d.vehicule === v.id;
            return (
              <label key={v.id} className="relative">
                <input
                  type="radio"
                  name="vehicule"
                  value={v.id}
                  checked={selected}
                  disabled={!!issue}
                  onChange={() => onChange({ vehicule: v.id })}
                  aria-describedby={errors.vehicule ? errorId("vehicule") : undefined}
                  className="peer absolute inset-0 z-10 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                />
                <span
                  className={`flex h-full overflow-hidden rounded-card border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-encre sm:flex-col ${
                    selected ? "border-laque bg-laque text-neige" : issue ? "border-granit/30 text-granit" : "border-granit/50 bg-white peer-hover:border-encre"
                  }`}
                >
                  <Photo
                    name={portraits[v.id]}
                    alt=""
                    sizes="(max-width: 639px) 110px, 220px"
                    className="w-26 shrink-0 self-stretch sm:aspect-[4/5] sm:w-full"
                    imgClassName={issue ? "opacity-45 grayscale" : ""}
                  />
                  <span className="flex min-h-26 flex-1 flex-col justify-center px-4 py-3 sm:min-h-0 sm:justify-start">
                    <span className="font-medium leading-snug">{v.name.replace("Mercedes ", "")}</span>
                    <span className={`small ${selected ? "text-brume" : "text-granit"}`}>{issue ?? v.capacity}</span>
                  </span>
                  {selected && (
                    <Check aria-hidden size={20} strokeWidth={2} className="mr-4 self-center sm:absolute sm:bottom-3 sm:right-3 sm:mr-0" />
                  )}
                </span>
              </label>
            );
          })}
        </div>
        <FieldError name="vehicule">{errors.vehicule}</FieldError>
      </fieldset>

      <section aria-labelledby="b-aller-titre">
        <h3 id="b-aller-titre" className="mb-3 text-[1.1875rem] font-medium leading-snug">
          {d.type === "aller-retour" ? "Aller" : "Jour et heure"}
        </h3>
        <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-8">
          <div>
            <Calendar
              id={fieldId("date")}
              label={d.type === "aller-retour" ? "Jour de l’aller" : "Jour du trajet"}
              rules={outbound}
              today={today}
              value={d.date}
              onValue={(date) => onChange({ date, heure: keepTime(date, d.heure, outbound) })}
              cursor={cursor}
              onCursor={onCursor}
              invalid={!!errors.date}
              describedBy={describedBy("date", errors.date)}
            />
            <FieldError name="date">{errors.date}</FieldError>
            <AgendaNote agenda={agenda} hasFull={monthWeeks(monthOf(cursor)).flat().some((c) => c && dayStatus(c, outbound) === "full")} />
          </div>
          <TimePicker
            name="heure"
            label={d.type === "aller-retour" ? "Heure de l’aller" : "Heure de départ"}
            date={d.date}
            value={d.heure}
            onValue={(heure) => onChange({ heure })}
            rules={outbound}
            error={errors.heure}
          />
        </div>
      </section>

      {d.type === "aller-retour" && (
        <section aria-labelledby="b-retour-titre" id={fieldId("retourDate")}>
          <h3 id="b-retour-titre" className="mb-3 text-[1.1875rem] font-medium leading-snug">Retour</h3>
          {back ? (
            <div className="grid items-start gap-6 md:grid-cols-[minmax(0,1.35fr)_minmax(0,1fr)] md:gap-8">
              <div>
                <Calendar
                  id="b-retour-calendrier"
                  label="Jour du retour"
                  rules={back}
                  today={today}
                  value={d.retourDate}
                  onValue={(retourDate) => onChange({ retourDate, retourHeure: keepTime(retourDate, d.retourHeure, back) })}
                  cursor={shownReturn}
                  onCursor={onReturnCursor}
                  invalid={!!errors.retourDate}
                  describedBy={describedBy("retourDate", errors.retourDate)}
                />
                <FieldError name="retourDate">{errors.retourDate}</FieldError>
              </div>
              <TimePicker
                name="retourHeure"
                label="Heure du retour"
                date={dayStatus(d.retourDate || "0", back) === "out" ? "" : d.retourDate}
                value={d.retourHeure}
                onValue={(retourHeure) => onChange({ retourHeure })}
                rules={back}
                error={errors.retourHeure}
              />
            </div>
          ) : (
            <p className="border-t border-encre/15 pt-4 text-granit">
              Choisissez d’abord le jour et l’heure de l’aller.
            </p>
          )}
        </section>
      )}
    </div>
  );
}

function AgendaNote({ agenda, hasFull }: { agenda: Props["agenda"]; hasFull: boolean }) {
  const text = {
    idle: "Choisissez un véhicule pour voir ses jours libres.",
    loading: "Chargement des disponibilités…",
    live: hasFull ? "Les jours barrés sont complets pour ce véhicule." : "",
    off: "Nous vérifierons la disponibilité quand nous recevrons votre demande.",
  }[agenda];
  return <p role="status" className="small mt-3 text-granit empty:mt-0">{text}</p>;
}
