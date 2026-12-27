import type { Metadata } from "next";
import { Guests } from "@/components/business/guests";
import { BusinessHero } from "@/components/business/hero";
import { Interior } from "@/components/business/interior";
import { WorkingDay } from "@/components/business/working-day";
import { CtaBand } from "@/components/site/cta-band";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const businessMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Chauffeur business et VIP en Valais", "Business and VIP chauffeur in Valais"),
  description: pick(lang)(
    "Chauffeur privé pour vos déplacements d’affaires\u00A0: rendez-vous, séminaires, accueil de clients, à Sion, à Sierre, en Valais et dans toute la Suisse.",
    "A private chauffeur for your business travel: meetings, conferences, welcoming clients, in Sion, in Sierre, in Valais and all over Switzerland.",
  ),
  alternates: alternates(lang, "/business-et-vip"),
});

export function BusinessPage({ lang }: { lang: Lang }) {
  return (
    <>
      <BusinessHero lang={lang} />
      <Guests lang={lang} />
      <WorkingDay />
      <Interior lang={lang} />
      <CtaBand
        lang={lang}
        title={pick(lang)("Réservez votre déplacement", "Book your ride")}
        href="/reservation?vehicule=classe-s"
      />
    </>
  );
}
