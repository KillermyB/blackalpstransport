"use client";

import Form from "next/form";
import { useState, type ReactNode } from "react";
import { formatDuration } from "@/components/booking/dates";
import { PlaceCombobox } from "@/components/booking/place-combobox";
import { knownRoute } from "@/components/booking/places";
import { Button } from "@/components/ui/button";
import "./destination-line.css";

/**
 * Une grande ligne à compléter, qui ouvre la réservation avec le trajet déjà écrit.
 * Sans JavaScript, c'est un formulaire ordinaire vers /reservation?arrivee=…&depart=…
 */
export function DestinationLine({ children }: { children?: ReactNode }) {
  const [arrivee, setArrivee] = useState("");
  const [depart, setDepart] = useState("");
  const route = arrivee.trim() ? knownRoute(depart, arrivee) : undefined;

  return (
    <Form action="/reservation" className="mt-10 lg:mt-14">
      <PlaceCombobox
        id="aller-a" name="arrivee" label="Je vais à" placeholder="Ville ou aéroport" className="place-line place-line-large"
        value={arrivee} other={depart} onValue={setArrivee} describedBy="aller-a-route"
      />
      <p id="aller-a-route" aria-live="polite" className="nums mt-3 min-h-[2lh] text-brume sm:min-h-[1lh]">
        {route && (
          <>
            {depart.trim() ? "" : "Depuis Granges\u00A0: "}{route.km}&nbsp;km, environ {formatDuration(route.minutes)} sans trafic.
          </>
        )}
      </p>
      <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <PlaceCombobox
          id="partir-de" name="depart" label="En partant de" placeholder="Adresse ou ville" optional className="place-line"
          value={depart} other={arrivee} onValue={setDepart}
        />
        <div className="flex flex-wrap gap-3 max-sm:[&>*]:grow">
          <Button type="submit">Continuer la demande</Button>
          {children}
        </div>
      </div>
    </Form>
  );
}
