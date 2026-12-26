import type { Metadata } from "next";
import { CtaBand } from "@/components/site/cta-band";
import { Board } from "@/components/travel/board";
import { Outings } from "@/components/travel/outings";
import { PickupTime } from "@/components/travel/pickup-time";
import { Stations } from "@/components/travel/stations";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Transfert aéroport Genève et Sion, Valais",
  description:
    "Chauffeur privé entre le Valais et les aéroports de Genève, Sion, Zurich et Milan. Crans-Montana, Zermatt et Verbier, jusqu’à 16\u00A0passagers.",
  alternates: { canonical: `${site.url}/voyage-et-loisirs` },
};

export default function VoyagePage() {
  return (
    <>
      <Board />
      <PickupTime />
      <Stations />
      <Outings />
      <CtaBand
        title="Réservez votre transfert"
        action="Réserver un transfert"
      />
    </>
  );
}
