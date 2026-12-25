import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ComponentType } from "react";
import { Fleet } from "@/components/home/fleet";
import { Hero } from "@/components/home/hero";
import { Partners } from "@/components/home/partners";
import { Services } from "@/components/home/services";
import { Story } from "@/components/home/story";
import { LastMinuteTeaser } from "@/components/last-minute/teaser";
import { ProfileExplorer } from "@/components/routes/profile-explorer";
import { CtaBand } from "@/components/site/cta-band";
import { Hero1 } from "@/components/variants/hero-1";
import { Hero2 } from "@/components/variants/hero-2";
import { Hero3 } from "@/components/variants/hero-3";
import { Hero4 } from "@/components/variants/hero-4";
import { Hero5 } from "@/components/variants/hero-5";
import { variants } from "@/components/variants/list";
import { Switcher } from "@/components/variants/switcher";

const heroes: Record<string, ComponentType> = { "0": Hero, "1": Hero1, "2": Hero2, "3": Hero3, "4": Hero4, "5": Hero5 };

export const dynamicParams = false;
export const generateStaticParams = () => variants.map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  return { title: `Variante ${id}`, robots: { index: false, follow: false } };
}

/** La page d'accueil complète, avec un autre hero. */
export default async function VariantPage({ params }: Props) {
  const { id } = await params;
  const HeroVariant = heroes[id];
  if (!HeroVariant) notFound();
  return (
    <>
      <HeroVariant />
      <Services />
      <Fleet />
      <ProfileExplorer />
      <Story />
      <LastMinuteTeaser />
      <Partners />
      <CtaBand />
      <Switcher id={id} />
    </>
  );
}
