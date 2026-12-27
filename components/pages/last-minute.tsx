import type { Metadata } from "next";
import { Booking } from "@/components/last-minute/booking";
import { LastMinuteOpening } from "@/components/last-minute/opening";
import { Stories } from "@/components/last-minute/stories";
import { CtaBand } from "@/components/site/cta-band";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const lastMinuteMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Last Minute, trajets à prix réduit en Valais", "Last Minute, reduced-price rides in Valais"),
  description: pick(lang)(
    "Jusqu’à 50\u00A0% de réduction sur des trajets privés avec chauffeur en Valais. Offres en story Instagram, réservation par WhatsApp.",
    "Up to 50% off private rides with a chauffeur in Valais. Offers in Instagram stories, booking by WhatsApp.",
  ),
  alternates: alternates(lang, "/last-minute"),
});

export function LastMinutePage({ lang }: { lang: Lang }) {
  return (
    <>
      <LastMinuteOpening lang={lang} />
      <Stories lang={lang} />
      <Booking />
      <CtaBand
        lang={lang}
        title={pick(lang)("Un autre jour, une autre heure\u00A0?", "Another day, another time?")}
        text={pick(lang)("Hors Last Minute, vous choisissez la date, l’heure et le véhicule.", "Outside Last Minute, you choose the date, the time and the vehicle.")}
      />
    </>
  );
}
