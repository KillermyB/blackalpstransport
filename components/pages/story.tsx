import type { Metadata } from "next";
import { CtaBand } from "@/components/site/cta-band";
import { Closing } from "@/components/story/closing";
import { Cover } from "@/components/story/cover";
import { Father } from "@/components/story/father";
import { Relay } from "@/components/story/relay";
import { SideBySide } from "@/components/story/side-by-side";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const storyMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Notre histoire, de père à fille", "Our story, from father to daughter"),
  description: pick(lang)(
    "À Granges, en Valais, Emi a repris en 2026 l’entreprise de transport de son père, qui a plus de vingt ans de métier.",
    "In Granges, Valais, Emi took over in 2026 the transport business of her father, who has over twenty years’ experience.",
  ),
  alternates: alternates(lang, "/notre-histoire"),
});

export function StoryPage({ lang }: { lang: Lang }) {
  return (
    <>
      <Cover lang={lang} />
      <Father lang={lang} />
      <Relay />
      <SideBySide lang={lang} />
      <Closing lang={lang} />
      <CtaBand lang={lang} />
    </>
  );
}
