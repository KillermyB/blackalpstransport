import type { Metadata } from "next";
import { Comparison } from "@/components/fleet/comparison";
import { VehicleSection } from "@/components/fleet/vehicle-section";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { fleet, type VehicleId } from "@/lib/fleet";

export const metadata: Metadata = {
  title: "Flotte Mercedes avec chauffeur",
  description:
    "Classe S, Classe V jusqu’à 7 passagers, Sprinter jusqu’à 16 et Sprinter adapté au fauteuil roulant. Photos et réservation, au départ du Valais.",
  alternates: { canonical: "/flotte" },
};

const surface: Record<VehicleId, "neige" | "laque" | "givre"> = {
  "classe-s": "neige",
  "classe-v": "laque",
  sprinter: "neige",
  pmr: "givre",
};

export default function FleetPage() {
  return (
    <>
      <PageHero
        title="Notre flotte Mercedes"
        lead="Quatre véhicules noirs ou gris foncé, de la berline au minibus de seize places. Choisissez selon le nombre de passagers et ce que vous emportez."
        photo="v-montagnes"
        focus="50% 78%"
      >
        {fleet.map((v) => (
          <ButtonLink key={v.id} href={`#${v.id}`} variant="ghost" className="px-5">
            {v.name.replace("Mercedes ", "")}
          </ButtonLink>
        ))}
      </PageHero>
      {fleet.map((v) => (
        <VehicleSection key={v.id} vehicle={v} surface={surface[v.id]} />
      ))}
      <Comparison />
      <CtaBand title={"Un doute sur le véhicule\u00A0?"} text="Dites-nous combien vous êtes et ce que vous transportez. Nous vous conseillons le bon véhicule." />
    </>
  );
}
