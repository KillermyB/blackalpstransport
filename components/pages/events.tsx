import type { Metadata } from "next";
import { EventsHero } from "@/components/events/hero";
import { Occasions } from "@/components/events/occasions";
import { Timetable } from "@/components/events/timetable";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const eventsMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Transport mariage et groupe en Valais", "Wedding and group transport in Valais"),
  description: pick(lang)(
    "Mariages, anniversaires, séminaires, concerts et navettes en Valais. Berline, van et minibus avec chauffeur, selon votre programme.",
    "Weddings, birthdays, conferences, concerts and shuttles in Valais. Saloon, van and minibus with a chauffeur, around your schedule.",
  ),
  alternates: alternates(lang, "/transport-sur-mesure"),
});

export function EventsPage({ lang }: { lang: Lang }) {
  return (
    <>
      <EventsHero lang={lang} />
      <Timetable lang={lang} />
      <Occasions />
    </>
  );
}
