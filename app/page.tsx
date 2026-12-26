import type { Metadata } from "next";
import { Fleet } from "@/components/home/fleet";
import { Hero } from "@/components/home/hero";
import { Partners } from "@/components/home/partners";
import { Services } from "@/components/home/services";
import { Story } from "@/components/home/story";
import { LastMinuteTeaser } from "@/components/last-minute/teaser";
import { ProfileExplorer } from "@/components/routes/profile-explorer";
import { CtaBand } from "@/components/site/cta-band";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: "Chauffeur privé en Valais | Black Alps Transport" },
  description:
    "Chauffeur privé à Granges, entre Sion et Sierre\u00A0: aéroports, déplacements d’affaires, groupes jusqu’à 16\u00A0personnes et transport en fauteuil roulant.",
  alternates: { canonical: `${site.url}/` },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <Services />
      <Fleet />
      <ProfileExplorer />
      <LastMinuteTeaser />
      <Story />
      <Partners />
      <CtaBand />
    </>
  );
}
