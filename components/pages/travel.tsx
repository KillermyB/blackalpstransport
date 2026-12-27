import type { Metadata } from "next";
import { CtaBand } from "@/components/site/cta-band";
import { Board } from "@/components/travel/board";
import { Outings } from "@/components/travel/outings";
import { PickupTime } from "@/components/travel/pickup-time";
import { Stations } from "@/components/travel/stations";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const travelMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Transfert aéroport Genève et Sion, Valais", "Geneva and Sion airport transfers, Valais"),
  description: pick(lang)(
    "Chauffeur privé entre le Valais et les aéroports de Genève, Sion, Zurich et Milan. Crans-Montana, Zermatt et Verbier, jusqu’à 16\u00A0passagers.",
    "Private chauffeur between Valais and the airports of Geneva, Sion, Zurich and Milan. Crans-Montana, Zermatt and Verbier, up to 16\u00A0passengers.",
  ),
  alternates: alternates(lang, "/voyage-et-loisirs"),
});

export function TravelPage({ lang }: { lang: Lang }) {
  return (
    <>
      <Board lang={lang} />
      <PickupTime />
      <Stations lang={lang} />
      <Outings lang={lang} />
      <CtaBand
        lang={lang}
        title={pick(lang)("Réservez votre transfert", "Book your transfer")}
        action={pick(lang)("Réserver un transfert", "Book a transfer")}
      />
    </>
  );
}
