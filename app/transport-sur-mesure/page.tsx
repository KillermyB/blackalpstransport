import type { Metadata } from "next";
import { EventsHero } from "@/components/events/hero";
import { Occasions } from "@/components/events/occasions";
import { StartProject } from "@/components/events/start";
import { Timetable } from "@/components/events/timetable";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: "Transport mariage et groupe en Valais",
  description:
    "Mariages, anniversaires, séminaires, concerts et navettes en Valais. Berline, van et minibus avec chauffeur, selon votre programme.",
  alternates: { canonical: "/transport-sur-mesure" },
};

export default function SurMesurePage() {
  return (
    <>
      <EventsHero />
      <Timetable />
      <Occasions />
      <StartProject />
      <CtaBand
        title="Parlez-nous de votre événement"
        text="Indiquez la date, le lieu et le nombre de personnes. Nous vous répondons avec une proposition de véhicules et un prix."
        href="/reservation?type=mise-a-disposition"
        action="Réserver une date"
      />
    </>
  );
}
