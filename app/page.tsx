import type { Metadata } from "next";
import { Fleet } from "@/components/home/fleet";
import { Hero } from "@/components/home/hero";
import { Partners } from "@/components/home/partners";
import { Seasons } from "@/components/home/seasons";
import { Services } from "@/components/home/services";
import { Story } from "@/components/home/story";
import { LastMinuteTeaser } from "@/components/last-minute/teaser";
import { ProfileExplorer } from "@/components/routes/profile-explorer";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: { absolute: "Chauffeur privé en Valais | Black Alps Transport" },
  description:
    "Chauffeur privé au départ du Valais\u00A0: transferts aéroport, déplacements d’affaires, groupes jusqu’à 16 personnes et transport en fauteuil roulant.",
  alternates: { canonical: "/" },
};

/** Une fois par jour, pour que la section des saisons s’ouvre sur la bonne. */
export const revalidate = 86400;

export default function HomePage() {
  return (
    <>
      <Hero />
      <Services />
      <Fleet />
      <ProfileExplorer />
      <Seasons />
      <LastMinuteTeaser />
      <Story />
      <Partners />
      <CtaBand />
    </>
  );
}
