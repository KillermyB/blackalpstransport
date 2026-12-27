import type { ReactNode } from "react";
import { CtaBand } from "@/components/site/cta-band";
import { pick, type Lang } from "@/lib/i18n";
import { LegalToc } from "./legal-toc";

/** Sous chaque page légale en anglais. */
export const translated = "Last updated: December 2026. Translated from French. If the two versions differ, the French one applies.";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Mise en page de lecture : sommaire à gauche, texte à droite. */
export function LegalPage({ lang, title, lead, updated, sections }: {
  lang: Lang; title: string; lead: string; updated: string; sections: LegalSection[];
}) {
  const t = pick(lang);
  return (
    <>
      <section className="bg-laque text-neige">
        <div className="wrap pb-16 pt-36 lg:pb-20 lg:pt-44">
          <h1 className="display-xl max-w-[13.25em]">{title}</h1>
          <p className="lead mt-6 max-w-[52ch] text-neige/80">{lead}</p>
        </div>
      </section>
      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-12 gap-y-14 lg:grid-cols-12">
          <nav aria-label={t("Sommaire", "Contents")} className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <h2 className="font-medium">{t("Sur cette page", "On this page")}</h2>
              <LegalToc items={sections.map(({ id, title }) => ({ id, title }))} />
            </div>
          </nav>
          <div className="lg:col-span-7 lg:col-start-6">
            {sections.map((s) => (
              <section
                key={s.id}
                id={s.id}
                aria-labelledby={`${s.id}-titre`}
                className="border-t border-encre/15 py-10 first:border-t-0 first:pt-0 lg:scroll-mt-28"
              >
                <h2 id={`${s.id}-titre`} className="display-md">{s.title}</h2>
                <div className="mt-5 max-w-[64ch] space-y-4 [&_a]:underline [&_a]:decoration-encre/40 [&_a]:underline-offset-4 [&_a:hover]:decoration-encre [&_li]:pl-1 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:pl-5 [&_ul]:marker:text-granit">
                  {s.body}
                </div>
              </section>
            ))}
            <p className="small border-t border-encre/15 pt-6 text-granit">{updated}</p>
          </div>
        </div>
      </section>
      <CtaBand
        lang={lang}
        title={t("Une question sur ces pages\u00A0?", "A question about these pages?")}
        text={t("Écrivez-nous ou appelez-nous.", "Write to us or give us a call.")}
        href="/contact"
        action={t("Nous écrire", "Write to us")}
      />
    </>
  );
}
