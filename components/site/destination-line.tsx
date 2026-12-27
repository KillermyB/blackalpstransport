"use client";

import Form from "next/form";
import { useState, type ReactNode } from "react";
import { formatDuration } from "@/components/booking/dates";
import { PlaceCombobox } from "@/components/booking/place-combobox";
import { knownRoute } from "@/components/booking/places";
import { useLang } from "@/components/site/lang";
import { RouteLine } from "@/components/routes/route-line";
import { Button } from "@/components/ui/button";
import { knownRoad } from "@/lib/booking/time";
import { localize } from "@/lib/i18n";
import { origin } from "@/lib/routes";
import "./destination-line.css";

/**
 * Une grande ligne à compléter, qui ouvre la réservation avec le trajet déjà écrit. Dès que la destination
 * est reconnue, le trait du champ descend et prend le relief de la route.
 * Sans JavaScript, c'est un formulaire ordinaire vers /reservation?arrivee=…&depart=…
 */
export function DestinationLine({ children }: { children?: ReactNode }) {
  const { lang, t } = useLang();
  const [arrivee, setArrivee] = useState("");
  const [depart, setDepart] = useState("");
  const route = arrivee.trim() ? knownRoute(depart, arrivee) : undefined;
  // Le relief se dessine aussi depuis Sion ou Sierre, mais les kilomètres n'y seraient pas justes.
  const road = arrivee.trim() ? knownRoad(depart.trim() || origin.name, arrivee) : undefined;
  // Vers Granges, la même route se lit dans l'autre sens.
  const back = route && knownRoute("", arrivee) !== route;

  return (
    <Form action={localize(lang, "/reservation")} className="mt-10 lg:mt-14">
      <PlaceCombobox
        id="aller-a" name="arrivee" label={t("Je vais à", "I’m going to")} placeholder={t("Ville ou aéroport", "Town or airport")} className={`place-line place-line-large ${route ? "place-routed" : ""}`}
        value={arrivee} other={depart} onValue={setArrivee} describedBy="aller-a-route"
      />
      <div aria-hidden="true" className="place-route">
        {route && <RouteLine key={route.id} route={route} className={back ? "place-route-back" : ""} />}
      </div>
      <p id="aller-a-route" aria-live="polite" className="small nums mt-1 min-h-[1lh] text-brume">
        {road && (
          <>
            {depart.trim() ? "" : t("Depuis Granges\u00A0: ", "From Granges: ")}{road.km}&nbsp;km, {t("environ", "about")} {formatDuration(road.minutes)} {t("sans trafic", "without traffic")}.
          </>
        )}
      </p>
      <div className="mt-4 grid sm:mt-6 grid-cols-1 gap-x-12 gap-y-7 md:grid-cols-[minmax(0,1fr)_auto] md:items-end">
        <PlaceCombobox
          id="partir-de" name="depart" label={t("En partant de", "Leaving from")} placeholder={t("Adresse ou ville", "Address or town")} optional className="place-line"
          value={depart} other={arrivee} onValue={setDepart}
        />
        <div className="flex flex-wrap gap-3 max-sm:[&>*]:grow">
          <Button type="submit">{t("Continuer la demande", "Continue")}</Button>
          {children}
        </div>
      </div>
    </Form>
  );
}
