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
    "Jusqu’à 50\u00A0% de réduction sur une sélection de trajets privés avec chauffeur en Valais. Les offres sont publiées en story Instagram, la réservation se fait par WhatsApp.",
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
        text="Hors de ces offres, vous choisissez votre date, votre heure et votre véhicule. Nous vous répondons avec le prix et la confirmation."
      />
    </>
  );
}
