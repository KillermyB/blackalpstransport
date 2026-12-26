import type { Metadata } from "next";
import { Boarding } from "@/components/access/boarding";
import { DriverNotes } from "@/components/access/driver-notes";
import { AccessHero } from "@/components/access/hero";
import { Outings } from "@/components/access/outings";
import { SideDoor } from "@/components/access/side-door";
import { site } from "@/lib/site";
import "@/components/access/access.css";

export const metadata: Metadata = {
  title: "Transport PMR et fauteuil roulant, Valais",
  description:
    "Personnes en fauteuil roulant et seniors\u00A0: transport à Sion, à Sierre et en Valais. Plateforme homologuée, pour un rendez-vous médical ou une sortie.",
  alternates: { canonical: `${site.url}/transport-handicap-et-seniors` },
};

const booking = "/reservation?vehicule=pmr";

export default function HandicapPage() {
  return (
    <div className="access">
      <AccessHero booking={booking} />
      <Boarding />
      <SideDoor />
      <DriverNotes />
      <Outings booking={booking} />
    </div>
  );
}
