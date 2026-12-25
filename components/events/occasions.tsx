import { ArrowRight } from "lucide-react";
import Link from "next/link";

const occasions = [
  { title: "Anniversaires et fêtes privées", text: "Personne n’a besoin de conduire.", query: "type=mise-a-disposition" },
  { title: "Enterrements de vie de garçon ou de jeune fille", text: "Jusqu’à 16\u00A0personnes dans le même véhicule.", query: "type=mise-a-disposition&vehicule=sprinter" },
  { title: "Séminaires et conférences", text: "De la gare à la salle, au restaurant et à l’hôtel.", query: "type=mise-a-disposition&vehicule=sprinter" },
  { title: "Concerts et spectacles", text: "Un point de rendez-vous convenu pour la sortie.", query: "type=aller-retour" },
  { title: "Navettes", text: "Plusieurs allers-retours, selon l’horaire donné à vos invités.", query: "type=mise-a-disposition&vehicule=sprinter" },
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
                className="trace-row group grid grid-cols-[1fr_auto] items-center gap-x-6 gap-y-2 py-6 lg:grid-cols-[minmax(0,8fr)_minmax(0,3fr)_auto] lg:gap-x-12 lg:py-8"
              >
                <span className="max-lg:col-start-1 max-lg:row-start-1 text-[clamp(1.5rem,0.85rem+2.75vw,3.5rem)] font-[340] leading-[1.08] tracking-[-0.022em] [font-stretch:125%] text-balance">
                  {o.title}
                </span>
                <span className="text-balance text-brume transition-colors duration-200 group-hover:text-neige max-lg:col-start-1 max-lg:row-start-2">{o.text}</span>
                <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="transition-transform duration-200 ease-route group-hover:translate-x-1 max-lg:col-start-2 max-lg:row-start-1" />
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
