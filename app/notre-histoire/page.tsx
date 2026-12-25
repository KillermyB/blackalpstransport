import type { Metadata } from "next";
import { CtaBand } from "@/components/site/cta-band";
import { Closing } from "@/components/story/closing";
import { Cover } from "@/components/story/cover";
import { Father } from "@/components/story/father";
import { RidgeTimeline } from "@/components/story/ridge-timeline";
import { SideBySide } from "@/components/story/side-by-side";

export const metadata: Metadata = {
  title: "Notre histoire, de père en fille",
  description:
    "Le père d’Emi a plus de vingt ans de métier dans le transport. En 2026, sa fille a repris l’entreprise familiale, à Granges en Valais.",
  alternates: { canonical: "/notre-histoire" },
};

export default function StoryPage() {
  return (
    <>
      <Cover />
      <Father />
      <RidgeTimeline />
      <SideBySide />
      <Closing />
      <CtaBand />
    </>
  );
}
