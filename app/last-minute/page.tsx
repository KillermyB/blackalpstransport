import type { Metadata } from "next";
import { Booking } from "@/components/last-minute/booking";
import { LastMinuteOpening } from "@/components/last-minute/opening";
import { Offer } from "@/components/last-minute/offer";
import { Share } from "@/components/last-minute/share";
import { Stories } from "@/components/last-minute/stories";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: "Last Minute, trajets de dernière minute",
  description:
    "Jusqu’à 50\u00A0% de réduction sur des trajets privés avec chauffeur en Valais. Offres en story Instagram, réservation par WhatsApp.",
  alternates: { canonical: "/last-minute" },
};

export default function LastMinutePage() {
  return (
    <>
      <LastMinuteOpening />
      <Stories />
      <Offer />
      <Booking />
      <Share />
      <CtaBand
        title="Un autre jour, une autre heure"
        text="Hors de ces offres, vous choisissez votre date, votre heure et votre véhicule. Nous vérifions la disponibilité et vous donnons le prix."
      />
    </>
  );
}
