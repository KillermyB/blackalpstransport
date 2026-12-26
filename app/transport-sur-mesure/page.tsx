import type { Metadata } from "next";
import { EventsHero } from "@/components/events/hero";
import { Occasions } from "@/components/events/occasions";
import { Timetable } from "@/components/events/timetable";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Transport mariage et groupe en Valais",
  description:
    "Mariages, anniversaires, séminaires, concerts et navettes en Valais. Berline, van et minibus avec chauffeur, selon votre programme.",
  alternates: { canonical: `${site.url}/transport-sur-mesure` },
};

export default function SurMesurePage() {
  return (
    <>
      <EventsHero />
      <Timetable />
      <Occasions />
    </>
  );
}
