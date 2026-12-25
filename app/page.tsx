import type { Metadata } from "next";
import { Fleet } from "@/components/home/fleet";
import { Hero } from "@/components/home/hero";
import { Partners } from "@/components/home/partners";
import { Services } from "@/components/home/services";
import { Story } from "@/components/home/story";
import { ProfileExplorer } from "@/components/routes/profile-explorer";
import { CtaBand } from "@/components/site/cta-band";

export const metadata: Metadata = {
  title: { absolute: "Chauffeur privé en Valais | Black Alps Transport" },
  description:
    "Transport avec chauffeur au départ du Valais : aéroports, business, groupes jusqu’à 16 personnes et véhicule adapté au fauteuil roulant.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return (
    <>
      <Hero />
      <Services />
      <ProfileExplorer />
      <Fleet />
      <Story />
      <Partners />
      <CtaBand />
    </>
  );
}
