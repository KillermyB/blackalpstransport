import type { Metadata } from "next";
import { Booking } from "@/components/last-minute/booking";
import { LastMinuteOpening } from "@/components/last-minute/opening";
import { Stories } from "@/components/last-minute/stories";
import { CtaBand } from "@/components/site/cta-band";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Last Minute, trajets à prix réduit en Valais",
  description:
    "Jusqu’à 50\u00A0% de réduction sur des trajets privés avec chauffeur en Valais. Offres en story Instagram, réservation par WhatsApp.",
  alternates: { canonical: `${site.url}/last-minute` },
};

export default function LastMinutePage() {
  return (
    <>
      <LastMinuteOpening />
      <Stories />
      <Booking />
      <CtaBand
        title="Un autre jour, une autre heure"
        text="Hors de ces offres, vous choisissez votre date, votre heure et votre véhicule."
      />
    </>
  );
}
