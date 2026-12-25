"use client";

import { Check } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { fleet, vehicleById, type VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import { MAX_PASSENGERS, MAX_WHEELCHAIRS, vehicleIssue, type Draft, type Errors } from "./draft";
import { describedBy, errorId, FieldError, fieldId, PhoneLink, Stepper } from "./fields";

const portraits: Record<VehicleId, PhotoName> = {
  "classe-s": "s-face",
  "classe-v": "v-automne-face",
  sprinter: "sprinter-coteaux",
  pmr: "pmr-rampe",
};

type Props = { draft: Draft; errors: Errors; onChange: (patch: Partial<Draft>) => void };

/** Le nombre de personnes propose un véhicule ; on n'y touche que pour en changer. */
export function SectionGroup({ draft: d, errors, onChange }: Props) {
  return (
    <div>
      <h2 className="display-md mb-4">Combien de personnes&nbsp;?</h2>
      <div className="grid grid-cols-2 items-start gap-3 sm:gap-4">
        <Stepper
          name="passagers" label="Passagers" min={1} max={MAX_PASSENGERS} value={d.passagers}
          onValue={(passagers) => onChange({ passagers })}
          less="Retirer un passager" more="Ajouter un passager" error={errors.passagers} errorBelow
          hint={d.passagers === MAX_PASSENGERS && !errors.passagers ? <>Pour un groupe plus grand&nbsp;: <PhoneLink /></> : undefined}
        />
        <Stepper
          name="fauteuils" label="Fauteuils roulants" min={0} max={MAX_WHEELCHAIRS} value={d.fauteuils}
          onValue={(fauteuils) => onChange({ fauteuils })}
          less="Retirer un fauteuil roulant" more="Ajouter un fauteuil roulant"
          hint={d.fauteuils > 0 ? "Nous venons avec le Sprinter adapté." : undefined}
        />
      </div>
      <FieldError name="passagers">
        {errors.passagers && <>{errors.passagers} Pour un groupe plus grand, appelez-nous au <PhoneLink />.</>}
      </FieldError>

      <fieldset id={fieldId("vehicule")} aria-describedby={describedBy("vehicule", errors.vehicule)} className="mt-7">
        <legend className="mb-3 text-[1.0625rem] font-medium leading-snug">
          Véhicule{d.vehicule && !d.choisi && <span className="font-normal text-granit">, proposé pour votre groupe</span>}
        </legend>
        <p role="status" className="sr-only">{d.vehicule && !d.choisi ? `Véhicule proposé\u00A0: ${vehicleById(d.vehicule).name}` : ""}</p>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 sm:gap-3">
          {fleet.map((v) => {
            const issue = vehicleIssue(v, d);
            const on = d.vehicule === v.id;
            return (
              <label key={v.id} className="relative">
                <input
                  type="radio" name="vehicule" value={v.id} checked={on} disabled={!!issue}
                  onChange={() => onChange({ vehicule: v.id })}
                  aria-describedby={errors.vehicule ? errorId("vehicule") : undefined}
                  className="peer absolute inset-0 z-10 size-full cursor-pointer appearance-none opacity-0 disabled:cursor-not-allowed"
                />
                <span
                  className={`flex h-full flex-col overflow-hidden rounded-card border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-3 peer-focus-visible:outline-encre ${
                    on ? "border-laque bg-laque text-neige" : issue ? "border-granit/30 text-granit" : "border-granit/35 bg-white peer-hover:border-encre"
                  }`}
                >
                  <Photo
                    name={portraits[v.id]} alt="" sizes="(max-width: 639px) 46vw, 200px" className={`aspect-[4/3] w-full sm:aspect-square ${issue ? "bg-givre!" : ""}`}
                    imgClassName={issue ? "opacity-45 grayscale" : ""}
                  />
                  <span className="relative flex-1 px-3 py-3 leading-snug sm:px-3.5">
                    <span className="block font-medium">{v.name.replace("Mercedes ", "")}</span>
                    <span className={`small block ${on ? "text-brume" : "text-granit"}`}>{issue ?? v.capacity}</span>
                    {on && <Check aria-hidden size={18} strokeWidth={2} className="absolute right-3 top-3.5" />}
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
