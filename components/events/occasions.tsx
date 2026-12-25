import { ArrowRight } from "lucide-react";
import Link from "next/link";

const occasions = [
  { title: "Anniversaires et fêtes privées", query: "type=mise-a-disposition" },
  { title: "Enterrements de vie de garçon ou de jeune fille", query: "type=mise-a-disposition&vehicule=sprinter" },
  { title: "Séminaires et conférences", query: "type=mise-a-disposition&vehicule=sprinter" },
  { title: "Concerts et spectacles", query: "type=aller-retour" },
  { title: "Navettes", query: "type=mise-a-disposition&vehicule=sprinter" },
];

export function Occasions() {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap section-y">
        <h2 className="lead text-neige/80">Les autres occasions</h2>
        <ul className="mt-6 border-t border-neige/15 lg:mt-8" data-reveal>
          {occasions.map((o) => (
            <li key={o.title} className="border-b border-neige/15">
              <Link
                href={`/reservation?${o.query}`}
                className="trace-row group flex items-center justify-between gap-x-6 py-5 lg:py-7"
              >
                <span className="text-[clamp(1.5rem,0.85rem+2.75vw,3.5rem)] font-[340] leading-[1.08] tracking-[-0.022em] [font-stretch:125%] text-balance">
                  {o.title}
                </span>
                <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 ease-route group-hover:translate-x-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
