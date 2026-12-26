import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { isConfigured } from "@/lib/booking/google";
import { isEmailConfigured } from "@/lib/email/resend";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Réserver un chauffeur en Valais",
  description:
    "Demandez un trajet avec chauffeur en ligne\u00A0: départ, arrivée, véhicule et horaire. Nous vous répondons avec le prix et la confirmation.",
  alternates: { canonical: `${site.url}/reservation` },
};

/** Page statique : le lien suivi est lu dans le navigateur. */
export default function ReservationPage() {
  return <BookingForm linked={isConfigured() || isEmailConfigured()} />;
}
