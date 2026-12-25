"use client";

import { ArrowUpDown } from "lucide-react";
import { useState } from "react";
import { tripTypes } from "@/lib/booking/config";
import { showsTransportNumber, tripTypeLabels, type Draft, type Errors } from "./draft";
import { describedBy, errorId, fieldId } from "./fields";
import { PlaceCombobox } from "./place-combobox";
import { normalize } from "./places";

type Props = { draft: Draft; errors: Errors; onChange: (patch: Partial<Draft>) => void };

const shortcuts = {
  depart: ["Genève Aéroport", "Sion Aéroport", "Gare de Sion", "Granges", "Sierre", "Zermatt"],
  arrivee: ["Genève Aéroport", "Sion Aéroport", "Zermatt", "Verbier", "Crans-Montana", "Sion"],
};

/** Type de trajet et lieux, sur fond sombre. Deux touches suffisent pour un trajet courant. */
export function SectionTrip({ draft: d, errors, onChange }: Props) {
  const chartered = d.type === "mise-a-disposition";
  const [swapped, setSwapped] = useState("");
  const target = !d.depart.trim() ? "depart" : !d.arrivee.trim() && !chartered ? "arrivee" : null;
  const taken = normalize(target === "arrivee" ? d.depart : d.arrivee);
  const wrong = (["depart", "arrivee"] as const).filter((f) => errors[f]);

  return (
    <div>
      <fieldset>
        <legend className="sr-only">Type de trajet</legend>
        <div className="flex flex-wrap gap-x-4 max-sm:text-[1rem] sm:gap-x-7">
          {tripTypes.map((t) => (
            <label key={t} className="relative">
              <input
                type="radio" name="type" value={t} checked={d.type === t} onChange={() => onChange({ type: t })}
                className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
              />
              <span className="flex min-h-12 items-center border-b-2 border-transparent text-neige/75 transition-colors duration-150 peer-checked:border-lueur peer-checked:font-medium peer-checked:text-neige peer-hover:text-neige peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-neige">
                {tripTypeLabels[t]}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 rounded-card bg-neige p-1.5 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
        <PlaceCombobox
          id={fieldId("depart")} name="depart" label="Départ" placeholder="Adresse, ville, gare ou aéroport"
          value={d.depart} other={d.arrivee} onValue={(depart) => onChange({ depart })}
          invalid={!!errors.depart} describedBy={describedBy("depart", errors.depart)}
        />
        <div className={`relative h-px bg-encre/12 ${chartered ? "md:h-10 md:w-px" : "md:h-auto md:bg-transparent md:px-1"}`}>
          {!chartered && <button
            type="button"
            aria-label="Inverser le départ et l’arrivée"
            onClick={() => {
              onChange({ depart: d.arrivee, arrivee: d.depart });
              setSwapped(`Départ\u00A0: ${d.arrivee.trim() || "vide"}. Arrivée\u00A0: ${d.depart.trim() || "vide"}.`);
            }}
            className="absolute right-2 top-1/2 z-10 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-full border border-encre/15 bg-neige text-encre transition-colors duration-150 hover:bg-givre active:bg-givre md:static md:translate-y-0"
          >
            <ArrowUpDown aria-hidden size={20} strokeWidth={1.5} className="md:rotate-90" />
          </button>}
        </div>
        <PlaceCombobox
          id={fieldId("arrivee")} name="arrivee" optional={chartered}
          label={chartered ? "Destination ou programme" : "Arrivée"}
          placeholder={chartered ? "Par exemple un tour des vignes" : "Où allez-vous\u00A0?"}
          value={d.arrivee} other={d.depart} onValue={(arrivee) => onChange({ arrivee })}
          invalid={!!errors.arrivee} describedBy={describedBy("arrivee", errors.arrivee)}
        />
      </div>
      <p role="status" className="sr-only">{swapped}</p>
      {wrong.map((f) => (
        <p key={f} id={errorId(f)} className="mt-3 font-medium text-erreur-clair">{errors[f]}</p>
      ))}

      {/* Hauteur gardée : la suite ne bouge pas quand les raccourcis disparaissent. */}
      <div className="mt-3 min-h-12">
        {target ? (
          <div role="group" aria-label={target === "depart" ? "Départs proposés" : "Arrivées proposées"} className="-mx-5 flex items-center gap-2 overflow-x-auto px-5 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
            <span aria-hidden className="shrink-0 pr-1 text-brume">{target === "depart" ? "Je pars de" : "Je vais à"}</span>
            {shortcuts[target].filter((p) => normalize(p) !== taken).map((p) => (
              <button
                key={p} type="button" onClick={() => onChange({ [target]: p })}
                className="min-h-12 shrink-0 whitespace-nowrap rounded-control border border-neige/25 px-4 text-neige transition-colors duration-150 hover:border-neige/60 hover:bg-neige/8 focus-visible:-outline-offset-2"
              >
                {p}
              </button>
            ))}
          </div>
        ) : showsTransportNumber(d) ? (
          <label className="flex min-h-12 items-center gap-x-4">
            <span className="shrink-0 text-neige/80"><span className="max-sm:hidden">Numéro de vol ou de train</span><span className="sm:hidden">Vol ou train</span> <span className="text-brume">(facultatif)</span></span>
            <input
              id={fieldId("vol")} name="vol" value={d.vol} onChange={(e) => onChange({ vol: e.target.value })}
              maxLength={20} autoComplete="off" autoCapitalize="characters"
              className="h-12 w-full min-w-0 rounded-control sm:w-44 border border-neige/40 bg-transparent px-3 text-[1.0625rem] text-neige sm:px-4 outline-none transition-colors duration-150 hover:border-neige/70 focus-visible:border-neige focus-visible:outline-2 focus-visible:outline-neige"
            />
          </label>
        ) : null}
      </div>
    </div>
  );
}
