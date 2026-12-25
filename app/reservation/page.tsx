import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { toZurich } from "@/components/booking/dates";
import { readDraft } from "@/components/booking/draft";
import { isConfigured } from "@/lib/booking/google";
import { isEmailConfigured } from "@/lib/email/resend";

export const metadata: Metadata = {
  title: "Réserver un chauffeur en Valais",
  description:
    "Demandez un trajet avec chauffeur en ligne\u00A0: départ, arrivée, véhicule et horaire. Nous vous répondons avec le prix et la confirmation.",
  alternates: { canonical: "/reservation" },
};

type Query = Record<string, string | string[] | undefined>;

/** Valeurs transmises par l'accueil ou un lien ; tout ce qui est invalide est ignoré. */
const readQuery = ({ depart, arrivee, date, heure, passagers, fauteuils, vehicule, type, dureeHeures, retourDate, retourHeure }: Query) =>
  readDraft({ depart, arrivee, date, heure, passagers, fauteuils, vehicule, type, dureeHeures, retourDate, retourHeure }, toZurich(Date.now()).date);

type Props = { searchParams: Promise<Query> };

export default async function ReservationPage({ searchParams }: Props) {
  const initial = readQuery(await searchParams);
  // Page rendue à chaque visite : l'heure est celle de la demande.
  // eslint-disable-next-line react-hooks/purity
  return <BookingForm initial={initial} linked={isConfigured() || isEmailConfigured()} serverNow={Date.now()} />;
}
