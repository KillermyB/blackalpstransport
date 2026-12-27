import type { Metadata } from "next";
import { Stage } from "@/components/fleet/stage";
import { Viewer } from "@/components/fleet/viewer";
import { Adapted, ClasseS, ClasseV, Sprinter } from "@/components/fleet/vehicles";
import { CtaBand } from "@/components/site/cta-band";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const fleetMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Flotte Mercedes avec chauffeur, Valais", "Mercedes fleet with chauffeur, Valais"),
  description: pick(lang)(
    "Mercedes Classe S, Classe V jusqu’à 7\u00A0passagers, Sprinter jusqu’à 16 et Sprinter adapté au fauteuil roulant, avec chauffeur, au départ du Valais.",
    "Mercedes S-Class, V-Class for up to 7\u00A0passengers, Sprinter for up to 16 and wheelchair-accessible Sprinter, with a chauffeur, from Valais.",
  ),
  alternates: alternates(lang, "/flotte"),
});

export function FleetPage({ lang }: { lang: Lang }) {
  return (
    <>
      <Stage />
      <ClasseS lang={lang} />
      <ClasseV lang={lang} />
      <Sprinter lang={lang} />
      <Adapted lang={lang} />
      <CtaBand
        lang={lang}
        title={pick(lang)("Vous hésitez entre deux véhicules\u00A0?", "Can’t decide between two vehicles?")}
        text={pick(lang)("Appelez-nous, nous choisissons avec vous.", "Call us and we’ll choose together.")}
        call
      />
      <Viewer />
    </>
  );
}
