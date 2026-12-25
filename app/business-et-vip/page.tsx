import type { Metadata } from "next";
import { Guests } from "@/components/business/guests";
import { BusinessHero } from "@/components/business/hero";
import { Interior } from "@/components/business/interior";
import { WorkingDay } from "@/components/business/working-day";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: "Chauffeur business et VIP en Valais",
  description:
    "Chauffeur privé pour vos déplacements d’affaires\u00A0: rendez-vous, séminaires, accueil de clients, en Valais et dans toute la Suisse.",
  alternates: { canonical: "/business-et-vip" },
};

export default function BusinessPage() {
  return (
    <>
      <BusinessHero />
      <Guests />
      <WorkingDay />
      <Interior />
      <CtaBand
        title={"Réservez votre déplacement"}
        text="Indiquez la date, l’adresse et l’heure de départ. Nous vérifions la disponibilité et vous donnons le prix."
        href="/reservation?vehicule=classe-s"
        action="Réserver un trajet"
      />
    </>
  );
}
