"use client";

import { Check } from "lucide-react";
import { useLang } from "@/components/site/lang";
import { Photo } from "@/components/ui/photo";
import { fleetIn, shortName, vehicleById, type VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import { say } from "@/lib/messages";
import { MAX_PASSENGERS, MAX_WHEELCHAIRS, vehicleIssue, type Draft, type Errors } from "./draft";
import { describedBy, errorId, FieldError, fieldId, PhoneLink, Stepper } from "./fields";

const portraits: Record<VehicleId, PhotoName> = {
  "classe-s": "s-face",
  "classe-v": "v-automne-face",
  sprinter: "sprinter-aeroport-sion",
  pmr: "pmr-rampe",
};

type Props = { draft: Draft; errors: Errors; onChange: (patch: Partial<Draft>) => void };

/** Le nombre de personnes propose un véhicule ; on n'y touche que pour en changer. */
export function SectionGroup({ draft: d, errors, onChange }: Props) {
  const { lang, t } = useLang();
  return (
    <div>
      <div className="mx-auto grid max-w-[30rem] grid-cols-2 items-start gap-3 sm:gap-5">
        <Stepper
          name="passagers" label={t("Passagers", "Passengers")} min={1} max={MAX_PASSENGERS} value={d.passagers}
          onValue={(passagers) => onChange({ passagers })}
          less={t("Retirer un passager", "Remove a passenger")} more={t("Ajouter un passager", "Add a passenger")} error={errors.passagers} errorBelow
        />
        <Stepper
          name="fauteuils" label={t("Fauteuils roulants", "Wheelchairs")} min={0} max={MAX_WHEELCHAIRS} value={d.fauteuils}
          onValue={(fauteuils) => onChange({ fauteuils })}
          less={t("Retirer un fauteuil roulant", "Remove a wheelchair")} more={t("Ajouter un fauteuil roulant", "Add a wheelchair")}
        />
      </div>
      <div role="status" className="text-center">
        <FieldError name="passagers">
          {errors.passagers && <>{say(lang, errors.passagers)} {t("Pour un groupe plus grand, appelez-nous au", "For a larger group, call us on")} <PhoneLink />.</>}
        </FieldError>
        {d.passagers === MAX_PASSENGERS && !errors.passagers && <p className="small mt-2 text-brume">{t("Pour un groupe plus grand\u00A0:", "For a larger group:")} <PhoneLink className="text-neige" /></p>}
      </div>

      <fieldset id={fieldId("vehicule")} aria-describedby={describedBy("vehicule", errors.vehicule)} className="mt-3 sm:mt-4">
        <legend className="sr-only">{t("Véhicule", "Vehicle")}</legend>
        <p role="status" className="sr-only">{d.vehicule && !d.choisi ? `${t("Véhicule proposé\u00A0:", "Suggested vehicle:")} ${vehicleById(d.vehicule, lang).name}` : ""}</p>
        <div className="grid grid-cols-2 gap-2 md:grid-cols-4 md:gap-3">
          {fleetIn(lang).map((v) => {
            const issue = vehicleIssue(v, d, lang);
            const on = d.vehicule === v.id;
            return (
              <label key={v.id} className="group/car relative">
                <input
                  type="radio" name="vehicule" value={v.id} checked={on} disabled={!!issue}
                  onChange={() => onChange({ vehicule: v.id })}
                  aria-describedby={errors.vehicule ? errorId("vehicule") : undefined}
                  className="peer absolute inset-0 z-10 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                />
                <span
                  className={`flex h-full flex-col overflow-hidden rounded-card border transition-colors duration-200 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-neige ${
                    on ? "border-neige bg-neige text-encre" : issue ? "border-neige/15 text-neige/60" : "border-neige/25 peer-hover:border-neige"
                  }`}
                >
                  <Photo
                    lang={lang} name={portraits[v.id]} alt="" sizes="(max-width: 767px) 46vw, 230px" className="booking-car w-full"
                    imgClassName={`transition-[opacity,filter] duration-300 ${issue ? "opacity-30 grayscale" : on ? "" : "opacity-70 group-hover/car:opacity-100"}`}
                  />
                  <span className="booking-car-text relative flex-1 px-2.5 py-2.5 leading-snug sm:px-3.5">
                    <span className="block font-medium">{shortName(v.id, lang)}</span>
                    <span className={`small block leading-snug ${on ? "text-granit" : issue ? "" : "text-brume"}`}>{issue ?? v.capacity}</span>
                    {on && <Check aria-hidden size={18} strokeWidth={2} className="absolute right-1.5 top-3 max-sm:size-4 sm:right-3" />}
                  </span>
                </span>
              </label>
            );
          })}
        </div>
        <FieldError name="vehicule">{errors.vehicule}</FieldError>
      </fieldset>
    </div>
  );
}
