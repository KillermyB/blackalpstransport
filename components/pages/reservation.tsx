import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { isConfigured } from "@/lib/booking/google";
import { isEmailConfigured } from "@/lib/email/resend";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const reservationMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Réserver un chauffeur en Valais", "Book a chauffeur in Valais"),
  description: pick(lang)(
    "Demandez un trajet avec chauffeur en ligne\u00A0: départ, arrivée, véhicule et horaire. Nous vous répondons avec le prix et la confirmation.",
    "Request a ride with a chauffeur online: pick-up, destination, vehicle and time. We reply with the price and the confirmation.",
  ),
  alternates: alternates(lang, "/reservation"),
});

/** Page statique : le lien suivi est lu dans le navigateur. */
export function ReservationPage({ lang }: { lang: Lang }) {
  return <BookingForm linked={isConfigured() || isEmailConfigured()} />;
}
