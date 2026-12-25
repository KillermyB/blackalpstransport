import type { Metadata } from "next";
import { EventsHero } from "@/components/events/hero";
import { Occasions } from "@/components/events/occasions";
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
      <CtaBand
        title="Parlez-nous de votre événement"
        text="Une date et un nombre de personnes suffisent pour commencer."
        href="/reservation?type=mise-a-disposition"
        action="Réserver une date"
      />
    </>
  );
}
