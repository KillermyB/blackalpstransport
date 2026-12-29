import type { Metadata } from "next";
import { Fleet } from "@/components/home/fleet";
import { Hero } from "@/components/home/hero";
import { Partners } from "@/components/home/partners";
import { Services } from "@/components/home/services";
import { Story } from "@/components/home/story";
import { LastMinuteTeaser } from "@/components/last-minute/teaser";
import { ReviewsTeaser } from "@/components/reviews/teaser";
import { ProfileExplorer } from "@/components/routes/profile-explorer";
import { CtaBand } from "@/components/site/cta-band";
import { pick, type Lang } from "@/lib/i18n";
import { alternates, homeDescription } from "@/lib/page-meta";

export const homeMeta = (lang: Lang): Metadata => ({
  title: { absolute: pick(lang)("Chauffeur privé en Valais | Black Alps Transport", "Private chauffeur in Valais, Switzerland | Black Alps Transport") },
  description: homeDescription(lang),
  alternates: alternates(lang, "/"),
});

export function HomePage({ lang }: { lang: Lang }) {
  return (
    <>
      <Hero lang={lang} />
      <Services lang={lang} />
      <ReviewsTeaser lang={lang} />
      <Fleet lang={lang} />
      <ProfileExplorer />
      <LastMinuteTeaser lang={lang} />
      <Story lang={lang} />
      <Partners lang={lang} />
      <CtaBand lang={lang} />
    </>
  );
}
