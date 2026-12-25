import type { ReactNode } from "react";

export type Detail = { term: string; text: ReactNode };

/** Liste de définitions séparée par des filets. `large` : page la plus lisible du site. */
export function DetailList({ items, large = false, className = "" }: { items: Detail[]; large?: boolean; className?: string }) {
  return (
    <dl className={`border-t border-encre/15 ${className}`}>
      {items.map((d) => (
        <div
          key={d.term}
          className={`grid gap-x-8 gap-y-1 border-b border-encre/15 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] ${large ? "py-6" : "py-5"}`}
        >
          <dt className={`font-medium ${large ? "text-[1.25rem] leading-snug" : ""}`}>{d.term}</dt>
          <dd className={large ? "text-encre/85" : "text-granit"}>{d.text}</dd>
        </div>
      ))}
    </dl>
  );
}
