import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

const guests = [
  { who: "Un à trois invités", vehicle: "Classe\u00A0S", id: "classe-s" },
  { who: "Une équipe, jusqu’à\u00A07", vehicle: "Classe\u00A0V", id: "classe-v" },
  { who: "Un séminaire, jusqu’à\u00A016", vehicle: "Sprinter", id: "sprinter" },
];

export function Welcome() {
  return (
    <section className="bg-neige">
      <div className="grid lg:grid-cols-[7fr_5fr]">
        <div className="px-[clamp(1.25rem,4vw,4rem)] py-[clamp(4rem,8vw,7.5rem)] lg:pl-[calc(max(0px,(100vw-88rem)/2)+clamp(1.25rem,4vw,4rem))] lg:pr-[6vw]">
          <div className="max-w-[46rem]">
            <h2 className="display-lg max-w-[16ch]" data-reveal>L’accueil de vos invités</h2>
            <p className="lead mt-6 max-w-[46ch]">
              Donnez-nous leur nom, l’heure d’arrivée et un numéro où les joindre. Nous allons les chercher et nous les conduisons
              jusqu’à vous.
            </p>
            <ul className="mt-12 border-t border-encre/15" data-reveal>
              {guests.map((g) => (
                <li key={g.id} className="border-b border-encre/15">
                  <Link
                    href={`/reservation?vehicule=${g.id}`}
                    className="group grid grid-cols-[1fr_auto] items-center gap-x-6 py-5 sm:grid-cols-[1fr_9rem_auto] lg:py-6"
                  >
                    <span className="display-md">{g.who}</span>
                    <span className="text-granit transition-colors duration-200 group-hover:text-encre max-sm:col-start-1 max-sm:row-start-2">
                      <span className="sr-only">Réserver </span>{g.vehicle}
                    </span>
                    <ArrowRight
                      aria-hidden size={20} strokeWidth={1.5}
                      className="transition-transform duration-200 ease-route group-hover:translate-x-1 max-sm:row-span-2 max-sm:row-start-1"
                    />
                  </Link>
                </li>
              ))}
            </ul>
            <p className="mt-10 max-w-[52ch] text-granit">
              Adresse exacte, entrée à utiliser, état de la route, marge pour le trafic&nbsp;: nous voyons ces détails avant de venir. Pour
              plusieurs navettes le même jour, nous préparons le plan des trajets avec vous.
            </p>
            <p className="mt-3 flex flex-wrap gap-x-8 gap-y-1">
              <TextLink href="/transport-sur-mesure">Organiser un événement</TextLink>
              <TextLink href="/flotte">Voir la flotte</TextLink>
            </p>
          </div>
        </div>
        <Photo
          name="s-aviation"
          sizes="(max-width: 1023px) 100vw, 42vw"
          className="aspect-[4/5] sm:aspect-[4/3] lg:mt-[clamp(4rem,8vw,7.5rem)] lg:aspect-auto lg:min-h-[48rem] lg:rounded-tl-card"
          focus="42% 78%"
        />
      </div>
    </section>
  );
}
