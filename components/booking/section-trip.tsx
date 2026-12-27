"use client";

import { ArrowUpDown } from "lucide-react";
import { useRef, useState } from "react";
import { useLang } from "@/components/site/lang";
import { normalize } from "@/lib/booking/clean";
import { tripTypes } from "@/lib/booking/config";
import { knownRoad } from "@/lib/booking/time";
import { formatDuration } from "./dates";
import { tripTypeLabel, type Draft, type Errors } from "./draft";
import { describedBy, errorId, fieldId } from "./fields";
import { PlaceCombobox } from "./place-combobox";
import { placeIn } from "@/lib/routes";
import { say } from "@/lib/messages";
import { roadEnd } from "./places";

type Props = {
  draft: Draft;
  errors: Errors;
  onChange: (patch: Partial<Draft>) => void;
  /** Lieu choisi d'une touche, sans clavier */
  onPick: (patch: Partial<Draft>) => void;
};

const shortcuts = {
  depart: ["Genève Aéroport", "Sion Aéroport", "Gare de Sion", "Granges", "Sierre", "Zermatt"],
  arrivee: ["Genève Aéroport", "Sion Aéroport", "Zermatt", "Verbier", "Crans-Montana", "Sion"],
};

/** Type de trajet et lieux. Deux touches suffisent pour un trajet courant. */
export function SectionTrip({ draft: d, errors, onChange, onPick }: Props) {
  const { lang, t } = useLang();
  const chartered = d.type === "mise-a-disposition";
  const [swapped, setSwapped] = useState("");
  const chips = useRef<HTMLDivElement>(null);
  const lastPick = useRef(-Infinity);
  const target = !d.depart.trim() ? "depart" : !d.arrivee.trim() && !chartered ? "arrivee" : null;
  const taken = normalize(target === "arrivee" ? d.depart : d.arrivee);
  const wrong = (["depart", "arrivee"] as const).filter((f) => errors[f]);
  const road = knownRoad(d.depart, d.arrivee);
  const last = roadEnd(d, lang);
  /** Au téléphone, un long nom s'arrête avant le bouton d'inversion. */
  const beside = chartered ? "" : "max-md:pr-12";

  return (
    <div>
      <fieldset>
        <legend className="sr-only">{t("Type de trajet", "Type of ride")}</legend>
        <div className="flex flex-wrap justify-center gap-x-4 max-sm:text-[1rem] max-[23.5rem]:gap-x-3 max-[23.5rem]:text-[0.9375rem] sm:gap-x-8">
          {tripTypes.map((kind) => (
            <label key={kind} className="relative">
              <input
                type="radio" name="type" value={kind} checked={d.type === kind} onChange={() => onChange({ type: kind })}
                className="peer absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
              />
              <span className="flex min-h-12 items-center border-b-2 border-transparent text-brume transition-colors duration-150 peer-checked:border-neige peer-checked:font-medium peer-checked:text-neige peer-hover:text-neige peer-focus-visible:outline-2 peer-focus-visible:outline-offset-4 peer-focus-visible:outline-neige">
                {tripTypeLabel(kind, lang)}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-4 rounded-card bg-neige p-1.5 md:grid md:grid-cols-[1fr_auto_1fr] md:items-center">
        <PlaceCombobox
          id={fieldId("depart")} name="depart" label={t("Départ", "Pick-up")} placeholder={t("Adresse, gare ou aéroport", "Address, station or airport")} className={beside}
          value={d.depart} other={d.arrivee} onValue={(depart) => onChange({ depart })} onPick={(depart) => onPick({ depart })}
          invalid={!!errors.depart} describedBy={describedBy("depart", errors.depart)}
        />
        <div className={`relative h-px bg-encre/12 ${chartered ? "md:h-10 md:w-px" : "md:h-auto md:bg-transparent md:px-1"}`}>
          {!chartered && <button
            type="button"
            aria-label={t("Inverser le départ et l’arrivée", "Swap pick-up and destination")}
            onClick={() => {
              onChange({ depart: d.arrivee, arrivee: d.depart });
              const [from, to] = [d.arrivee, d.depart].map((p) => p.trim() || t("vide", "empty"));
              setSwapped(t(`Départ\u00A0: ${from}. Arrivée\u00A0: ${to}.`, `Pick-up: ${from}. Destination: ${to}.`));
            }}
            className="absolute right-2 top-1/2 z-10 inline-flex size-12 -translate-y-1/2 items-center justify-center rounded-full border border-encre/15 bg-neige text-encre transition-colors duration-150 hover:bg-givre active:bg-givre md:static md:translate-y-0"
          >
            <ArrowUpDown aria-hidden size={20} strokeWidth={1.5} className="md:rotate-90" />
          </button>}
        </div>
        <PlaceCombobox
          id={fieldId("arrivee")} name="arrivee" optional={chartered} freeText={chartered} className={beside}
          label={chartered ? t("Destination ou programme", "Destination or plan") : t("Arrivée", "Destination")}
          placeholder={chartered ? t("Par exemple un tour des vignes", "For example a vineyard tour") : t("Ville, station ou aéroport", "Town, resort or airport")}
          value={d.arrivee} other={d.depart} onValue={(arrivee) => onChange({ arrivee })} onPick={(arrivee) => onPick({ arrivee })}
          invalid={!!errors.arrivee} describedBy={describedBy("arrivee", errors.arrivee)}
        />
      </div>
      <p role="status" className="sr-only">{swapped}</p>
      {wrong.map((f) => (
        <p key={f} id={errorId(f)} className="mt-3 text-center font-medium text-erreur-clair">{say(lang, errors[f])}</p>
      ))}

      {d.panneau && (
        <p className="mt-3 text-center text-brume">
          {t("Panneau d’accueil\u00A0:", "Name board:")} <span className="text-neige [overflow-wrap:anywhere]">{d.panneau}</span>{" "}
          <button type="button" onClick={() => onChange({ panneau: "" })} className="-my-2.5 ml-1 py-2.5 underline underline-offset-4 transition-colors duration-150 hover:text-neige">{t("Retirer", "Remove")}</button>
        </p>
      )}

      {/* Hauteur gardée : la suite ne bouge pas quand les raccourcis laissent la place au trajet. */}
      <div className="mt-4 min-h-26 md:min-h-12">
        {target ? (
          <div ref={chips} tabIndex={-1} role="group" aria-label={target === "depart" ? t("Départs proposés", "Suggested pick-ups") : t("Arrivées proposées", "Suggested destinations")} className="flex flex-wrap items-center justify-center gap-2 outline-none">
            <span aria-hidden className="pr-1 text-brume max-md:w-full max-md:text-center">{target === "depart" ? t("Je pars de", "I’m leaving from") : t("Je vais à", "I’m going to")}</span>
            {shortcuts[target].map((p) => placeIn(lang, p)).filter((p) => normalize(p) !== taken).map((p) => (
              <button
                key={`${target}-${p}`} type="button"
                onClick={(e) => {
                  // Double-clic : l'arrivée proposée prend la place du départ choisi, le second clic ne la choisit pas.
                  if (e.detail > 1 || e.timeStamp - lastPick.current < 350) return;
                  lastPick.current = e.timeStamp;
                  // Le raccourci choisi disparaît : le clavier reste dans la liste, qui propose alors l'arrivée.
                  chips.current?.focus({ preventScroll: true });
                  onPick({ [target]: p });
                }}
                className="min-h-11 whitespace-nowrap rounded-control border border-neige/25 px-4 max-sm:nth-[n+7]:hidden transition-colors duration-150 hover:border-neige hover:bg-neige hover:text-encre max-sm:px-3 max-sm:text-[1rem]"
              >
                {p}
              </button>
            ))}
          </div>
        ) : (road || last) ? (
          <p className="nums mx-auto max-w-[52ch] text-center text-brume">
            {road && <span className="block text-neige">{road.km}&nbsp;km, {t("environ", "about")} {formatDuration(road.minutes)} {t("sans trafic", "without traffic")}</span>}
            {last?.note}
          </p>
        ) : null}
      </div>
    </div>
  );
}
