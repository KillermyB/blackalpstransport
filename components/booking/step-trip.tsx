"use client";

import { ArrowUpDown } from "lucide-react";
import { tripTypes, type TripType } from "@/lib/booking/types";
import { MAX_PASSENGERS, MAX_WHEELCHAIRS, showsTransportNumber, tripTypeLabels, type Draft, type Errors } from "./draft";
import { PhoneLink, Stepper, TextField } from "./fields";
import { PlaceCombobox } from "./place-combobox";

const typeHints: Record<TripType, string> = {
  "aller-simple": "D’un lieu à un autre",
  "aller-retour": "Nous revenons vous chercher",
  "mise-a-disposition": "Le chauffeur reste avec vous",
};

type Props = { draft: Draft; errors: Errors; onChange: (patch: Partial<Draft>) => void };

export function StepTrip({ draft: d, errors, onChange }: Props) {
  const chartered = d.type === "mise-a-disposition";
  return (
    <div className="grid gap-8">
      <fieldset>
        <legend className="mb-2 text-[1.0625rem] font-medium leading-snug">Type de trajet</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {tripTypes.map((t) => (
            <label key={t} className="relative">
              <input
                type="radio"
                name="type"
                value={t}
                checked={d.type === t}
                onChange={() => onChange({ type: t })}
                className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
              />
              <span className="group block h-full rounded-control border border-granit/70 bg-white px-4 py-2.5 leading-snug transition-colors duration-150 peer-checked:border-laque peer-checked:bg-laque peer-checked:text-neige peer-hover:border-encre peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-encre">
                <span className="block font-medium">{tripTypeLabels[t]}</span>
                <span className={`small block ${d.type === t ? "text-brume" : "text-granit"}`}>{typeHints[t]}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid items-start gap-x-3 gap-y-5 sm:grid-cols-[1fr_auto_1fr]">
        <PlaceCombobox
          name="depart"
          label="Départ"
          placeholder="Par exemple Granges"
          value={d.depart}
          other={d.arrivee}
          onValue={(depart) => onChange({ depart })}
          error={errors.depart}
        />
        <button
          type="button"
          aria-label="Inverser le départ et l’arrivée"
          onClick={() => onChange({ depart: d.arrivee, arrivee: d.depart })}
          className="mt-[1.95rem] hidden size-13 items-center justify-center rounded-control text-granit transition-colors duration-150 hover:bg-encre/6 hover:text-encre sm:inline-flex"
        >
          <ArrowUpDown aria-hidden size={20} strokeWidth={1.5} className="rotate-90" />
        </button>
        <PlaceCombobox
          name="arrivee"
          label={chartered ? "Destination ou programme" : "Arrivée"}
          optional={chartered}
          placeholder={chartered ? "Par exemple un tour des vignes" : "Par exemple Genève Aéroport"}
          value={d.arrivee}
          other={d.depart}
          onValue={(arrivee) => onChange({ arrivee })}
          error={errors.arrivee}
        />
        {showsTransportNumber(d) && (
          <div className="sm:col-span-3">
            <TextField
              name="vol"
              label="Numéro de vol ou de train"
              optional
              placeholder="Par exemple LX 1807"
              maxLength={20}
              autoComplete="off"
              autoCapitalize="characters"
              value={d.vol}
              onValue={(vol) => onChange({ vol })}
            />
          </div>
        )}
      </div>

      <div className={`grid items-start gap-5 ${chartered ? "sm:grid-cols-3" : "sm:grid-cols-2"}`}>
        {chartered && (
          <Stepper
            name="dureeHeures" label="Durée" unit="heures" min={2} max={14} value={d.dureeHeures}
            onValue={(dureeHeures) => onChange({ dureeHeures })}
            less="Une heure de moins" more="Une heure de plus" error={errors.dureeHeures}
          />
        )}
        <Stepper
          name="passagers" label="Passagers" min={1} max={MAX_PASSENGERS} value={d.passagers}
          onValue={(passagers) => onChange({ passagers })}
          less="Retirer un passager" more="Ajouter un passager"
          error={errors.passagers}
          hint={errors.passagers || d.passagers === MAX_PASSENGERS ? <>Pour un groupe plus grand&nbsp;: <PhoneLink /></> : undefined}
        />
        <Stepper
          name="fauteuils" label="Dont en fauteuil roulant" min={0} max={MAX_WHEELCHAIRS} value={d.fauteuils}
          onValue={(fauteuils) => onChange({ fauteuils })}
          less="Retirer un fauteuil roulant" more="Ajouter un fauteuil roulant"
          hint={d.fauteuils > 0 ? "Nous venons avec le véhicule à plateforme." : undefined}
        />
      </div>

      <TextField
        name="bagages" label="Bagages" optional maxLength={120} autoComplete="off"
        placeholder="Par exemple 3 valises et 2 paires de skis"
        value={d.bagages} onValue={(bagages) => onChange({ bagages })}
      />
    </div>
  );
}
