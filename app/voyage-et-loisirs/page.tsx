import type { Metadata } from "next";
import { CtaBand } from "@/components/site/cta-band";
import { Board } from "@/components/travel/board";
import { Outings } from "@/components/travel/outings";
import { PickupTime } from "@/components/travel/pickup-time";
import { Prepare } from "@/components/travel/prepare";
import { Stations } from "@/components/travel/stations";

export const metadata: Metadata = {
  title: "Transfert aéroport Sion et Genève",
  description:
    "Transferts avec chauffeur depuis et vers les aéroports de Sion et de Genève, excursions et sorties en groupe en Valais, jusqu’à 16 passagers.",
  alternates: { canonical: "/voyage-et-loisirs" },
};

export default function VoyagePage() {
  return (
    <>
      <Board />
      <PickupTime />
      <Stations />
      <Outings />
      <Prepare />
      <CtaBand
        title="Réservez votre transfert"
        text="Indiquez la date, le lieu de départ et le numéro de vol. Nous vérifions la disponibilité et vous donnons le prix."
        action="Réserver un transfert"
      />
    </>
  );
}
