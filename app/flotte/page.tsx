import type { Metadata } from "next";
import { Compare } from "@/components/fleet/compare";
import { Stage } from "@/components/fleet/stage";
import { Viewer } from "@/components/fleet/viewer";
import { Adapted, ClasseS, ClasseV, Sprinter } from "@/components/fleet/vehicles";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: "Flotte Mercedes avec chauffeur",
  description:
    "Mercedes Classe S, Classe V jusqu’à 7 passagers, Sprinter jusqu’à 16 et Sprinter adapté au fauteuil roulant, avec chauffeur, au départ du Valais.",
  alternates: { canonical: "/flotte" },
};

export default function FleetPage() {
  return (
    <>
      <Stage />
      <ClasseS />
      <ClasseV />
      <Sprinter />
      <Adapted />
      <Compare />
      <CtaBand
        title={"Vous hésitez entre deux véhicules\u00A0?"}
        text="Appelez-nous, ou indiquez dans votre demande le nombre de passagers et les bagages. Nous vérifions la disponibilité et vous donnons le prix."
      />
      <Viewer />
    </>
  );
}
