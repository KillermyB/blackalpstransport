import type { Metadata } from "next";
import { Stage } from "@/components/fleet/stage";
import { Viewer } from "@/components/fleet/viewer";
import { Adapted, ClasseS, ClasseV, Sprinter } from "@/components/fleet/vehicles";
import { CtaBand } from "@/components/site/cta-band";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Flotte Mercedes avec chauffeur, Valais",
  description:
    "Mercedes Classe S, Classe V jusqu’à 7\u00A0passagers, Sprinter jusqu’à 16 et Sprinter adapté au fauteuil roulant, avec chauffeur, au départ du Valais.",
  alternates: { canonical: `${site.url}/flotte` },
};

export default function FleetPage() {
  return (
    <>
      <Stage />
      <ClasseS />
      <ClasseV />
      <Sprinter />
      <Adapted />
      <CtaBand
        title={"Vous hésitez entre deux véhicules\u00A0?"}
        text="Appelez-nous, nous choisissons avec vous."
        call
      />
      <Viewer />
    </>
  );
}
