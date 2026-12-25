import type { ReactNode } from "react";
import { CtaBand } from "@/components/site/cta-band";

export type LegalSection = { id: string; title: string; body: ReactNode };

/** Mise en page de lecture : sommaire à gauche, texte à droite. */
export function LegalPage({ title, lead, updated, sections }: {
  title: string; lead: string; updated: string; sections: LegalSection[];
}) {
  return (
    <>
      <section className="bg-laque text-neige">
        <div className="wrap pb-16 pt-36 lg:pb-20 lg:pt-44">
          <h1 className="display-xl max-w-[18ch]">{title}</h1>
          <p className="lead mt-6 max-w-[52ch] text-neige/80">{lead}</p>
        </div>
      </section>
      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-12 gap-y-14 lg:grid-cols-12">
          <nav aria-label="Sommaire" className="lg:col-span-4">
            <div className="lg:sticky lg:top-28">
              <h2 className="font-medium">Sur cette page</h2>
              <ul className="mt-3">
                {sections.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="inline-flex min-h-11 items-center leading-snug text-granit underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:text-encre hover:decoration-encre">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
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
        title="Une question sur ces pages&nbsp;?"
        text="Écrivez-nous ou appelez-nous, nous vous répondons directement."
        href="/contact"
        action="Nous écrire"
      />
    </>
  );
}
