import type { Metadata } from "next";
import { Boarding } from "@/components/access/boarding";
import { DriverNotes } from "@/components/access/driver-notes";
import { AccessHero } from "@/components/access/hero";
import { Outings } from "@/components/access/outings";
import { SideDoor } from "@/components/access/side-door";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";
import "@/components/access/access.css";

export const accessMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Transport PMR et fauteuil roulant, Valais", "Wheelchair-accessible transport, Valais"),
  description: pick(lang)(
    "Personnes en fauteuil roulant et seniors\u00A0: transport à Sion, à Sierre et en Valais. Plateforme homologuée, pour un rendez-vous médical ou une sortie.",
    "Wheelchair users and seniors: transport in Sion, in Sierre and all over Valais. Certified lift, for a medical appointment or a day out.",
  ),
  alternates: alternates(lang, "/transport-handicap-et-seniors"),
});

const booking = "/reservation?vehicule=pmr";

export function AccessPage({ lang }: { lang: Lang }) {
  return (
    <div className="access">
      <AccessHero lang={lang} booking={booking} />
      <Boarding />
      <SideDoor lang={lang} />
      <DriverNotes />
      <Outings lang={lang} booking={booking} />
    </div>
  );
}
