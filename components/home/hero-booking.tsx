"use client";

import { ArrowRight } from "lucide-react";
import { useState } from "react";
import { PlaceCombobox } from "@/components/booking/place-combobox";
import { buttonClass } from "@/components/ui/button";

const field = "min-w-0 rounded-[6px] border-l border-encre/12 px-5 py-3 focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-encre";
const label = "block text-[0.9375rem] font-medium leading-snug text-granit";
const input = "mt-0.5 h-7 w-full bg-transparent text-[1.0625rem] text-encre outline-none placeholder:text-granit";

/** Amorce de réservation : transmet la saisie à /reservation. */
export function HeroBooking() {
  const [depart, setDepart] = useState("");
  const [arrivee, setArrivee] = useState("");
  return (
    <form action="/reservation" aria-label="Demande de trajet" className="grid grid-cols-[1.25fr_1.25fr_1fr_0.75fr_auto] items-center rounded-card bg-neige p-1.5 text-encre">
      <PlaceCombobox up id="h-depart" name="depart" label="Départ" placeholder="Ex. Granges" value={depart} other={arrivee} onValue={setDepart} />
      <PlaceCombobox up id="h-arrivee" name="arrivee" label="Arrivée" placeholder="Ex. Genève Aéroport" value={arrivee} other={depart} onValue={setArrivee} className="border-l border-encre/12" />
      <div className={field}>
        <label htmlFor="h-date" className={label}>Date</label>
        <input id="h-date" name="date" type="date" className={input} />
      </div>
      <div className={field}>
        <label htmlFor="h-passagers" className={label}>Passagers</label>
        <input id="h-passagers" name="passagers" type="number" min={1} max={16} defaultValue={2} className={`${input} nums`} />
      </div>
      <button type="submit" className={buttonClass("black", "min-h-16 rounded-[6px] px-7")}>
        Réserver <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
      </button>
    </form>
  );
}
