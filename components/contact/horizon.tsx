import type { ReactNode } from "react";
import { RIDGE_LINE } from "@/components/ui/ridge";

/**
 * Pages sans issue (404, erreur) : un titre large dans le ciel noir, la crête, et la suite dans la neige.
 * `title` : un ou plusieurs groupes de mots, un par ligne sur téléphone. `size` : corps du titre, en largeur de page.
 */
export function Horizon({ title, size, text, children }: { title: string[]; size: string; text: ReactNode; children: ReactNode }) {
  return (
    <>
      <section className="bg-laque text-neige">
        <div className="wrap pt-32 lg:pt-40">
          <div className="@container">
            <h1 className={`font-[340] leading-[0.98] sm:whitespace-nowrap tracking-[-0.04em] -ml-[0.04em] [font-stretch:125%] ${size}`}>
              {title.map((words) => <span key={words} className="max-sm:block">{`${words} `}</span>)}
            </h1>
          </div>
        </div>
        <svg viewBox="0 0 1200 224" className="-mb-px mt-6 block h-auto w-full text-neige sm:mt-0" aria-hidden="true">
          <path d={`${RIDGE_LINE} V224 H0 Z`} fill="currentColor" />
        </svg>
      </section>
      <section className="bg-neige">
        <div className="wrap grid gap-x-12 gap-y-10 pb-20 pt-8 lg:grid-cols-12 lg:pb-28 lg:pt-10">
          <p className="lead max-w-[36ch] lg:col-span-5">{text}</p>
          <div className="lg:col-span-6 lg:col-start-7">{children}</div>
        </div>
      </section>
    </>
  );
}

/** Une ligne de la liste des issues : le lien en grand, sa précision à droite. */
export const exitRow =
  "trace-row display-md [&>svg:first-child]:translate-none! flex min-h-16 w-full items-center justify-between gap-6 border-b border-encre/20 py-3 text-left";
