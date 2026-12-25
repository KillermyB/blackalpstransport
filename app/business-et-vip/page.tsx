import type { Metadata } from "next";
import { BusinessHero } from "@/components/business/hero";
import { Interior } from "@/components/business/interior";
import { Welcome } from "@/components/business/welcome";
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
      <WorkingDay />
      <Interior />
      <Welcome />
      <CtaBand
        title={"Réservez votre déplacement"}
        text="Indiquez la date, l’adresse et l’heure de départ. Nous vous répondons avec le prix et la confirmation."
        href="/reservation?vehicule=classe-s"
        action="Réserver un trajet"
      />
    </>
  );
}
