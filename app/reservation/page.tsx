import type { Metadata } from "next";
import { BookingForm } from "@/components/booking/booking-form";
import { toZurich } from "@/components/booking/dates";
import { readDraft } from "@/components/booking/draft";
import { site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Réserver un chauffeur en Valais",
  description:
    "Demandez un trajet avec chauffeur en ligne\u00A0: départ, arrivée, véhicule et horaire. Nous vous répondons avec le prix et la confirmation.",
  alternates: { canonical: "/reservation" },
};

type Query = Record<string, string | string[] | undefined>;

/** Valeurs transmises par l'accueil ou un lien ; tout ce qui est invalide est ignoré. */
const readQuery = ({ depart, arrivee, date, passagers, vehicule, type }: Query) =>
  readDraft({ depart, arrivee, date, passagers, vehicule, type }, toZurich(Date.now()).date);

type Props = { searchParams: Promise<Query> };

export default async function ReservationPage({ searchParams }: Props) {
  const initial = readQuery(await searchParams);
  return (
    <>
      <section className="bg-laque text-neige">
        <div className="wrap pb-9 pt-26 lg:pb-11 lg:pt-32">
          <h1 className="display-lg">Réserver un trajet</h1>
          <p className="mt-3 text-neige/80">
            Envoyez votre demande en trois étapes. Le trajet est réservé une fois que nous vous avons répondu avec le prix et la
            confirmation.
          </p>
          <p className="mt-1 text-neige/80">
            Vous préférez en parler&nbsp;?{" "}
            <a href={telHref} className="nums -my-2.5 inline-block whitespace-nowrap py-2.5 text-neige underline underline-offset-4">{site.phone}</a>
          </p>
        </div>
      </section>
      <section aria-label="Demande de réservation" className="bg-neige text-encre">
        <div className="wrap pb-20 pt-8 lg:pb-28 lg:pt-10">
          <BookingForm initial={initial} />
        </div>
      </section>
    </>
  );
}
