import type { Metadata } from "next";
import { CtaBand } from "@/components/site/cta-band";
import { Closing } from "@/components/story/closing";
import { Cover } from "@/components/story/cover";
import { Father } from "@/components/story/father";
import { Relay } from "@/components/story/relay";
import { SideBySide } from "@/components/story/side-by-side";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Notre histoire, de père en fille",
  description:
    "À Granges, en Valais, Emi a repris en 2026 l’entreprise de transport de son père, qui a plus de vingt ans de métier.",
  alternates: { canonical: `${site.url}/notre-histoire` },
};

export default function StoryPage() {
  return (
    <>
      <Cover />
      <Father />
      <Relay />
      <SideBySide />
      <Closing />
      <CtaBand />
    </>
  );
}
