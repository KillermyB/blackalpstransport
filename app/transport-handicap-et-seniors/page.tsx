import type { Metadata } from "next";
import { Boarding } from "@/components/access/boarding";
import { DriverNotes } from "@/components/access/driver-notes";
import { AccessHero } from "@/components/access/hero";
import { Outings } from "@/components/access/outings";
import { SideDoor } from "@/components/access/side-door";
import { CtaBand } from "@/components/site/cta-band";
import "@/components/access/access.css";

export const metadata: Metadata = {
  title: "Transport PMR et seniors en Valais",
  description:
    "Transport de personnes en fauteuil roulant et de seniors en Valais. Véhicule à plateforme homologuée, pour un rendez-vous médical ou une sortie.",
  alternates: { canonical: "/transport-handicap-et-seniors" },
};

const booking = "/reservation?vehicule=pmr";

export default function HandicapPage() {
  return (
    <div className="access">
      <AccessHero booking={booking} />
      <Boarding />
      <SideDoor />
      <DriverNotes />
      <Outings />
      <CtaBand
        title="Réservez un transport adapté"
        text="Pour vous ou pour un proche, appelez-nous ou envoyez votre demande en ligne. Nous vérifions la disponibilité et vous donnons le prix."
        href={booking}
        action="Réserver le Sprinter adapté"
      />
    </div>
  );
}
