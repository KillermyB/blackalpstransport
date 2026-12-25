import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

/** La place maximale de chaque véhicule ; le chiffre s'élargit avec lui. */
const sizes = [
  { max: 3, who: "Un à trois invités", vehicle: "Classe\u00A0S", id: "classe-s", width: "62%" },
  { max: 7, who: "Une équipe", vehicle: "Classe\u00A0V", id: "classe-v", width: "100%" },
  { max: 16, who: "Un séminaire", vehicle: "Sprinter", id: "sprinter", width: "125%" },
];

/** La place du passager d'abord, puis le véhicule selon le nombre d'invités. */
export function Interior() {
  return (
    <section className="cabin bg-neige">
      <div className="cabin-spread">
        <figure className="cabin-main">
          <Photo name="s-interieur-arriere" sizes="(max-width: 1023px) 100vw, 60vw" className="cabin-frame" focus="50% 58%" />
          <figcaption className="small text-granit">Places arrière de la Classe S, en cuir clair matelassé, avec écrans.</figcaption>
        </figure>
        <div className="cabin-text">
          <h2 className="display-xl" data-reveal>Travailler ou se reposer</h2>
          <p className="lead mt-6 max-w-[34ch]">
            Relisez un dossier, passez un appel, ou fermez les yeux jusqu’à l’arrivée.
          </p>
          <p className="mt-5 max-w-[36ch] text-granit">Vos conversations, vos invités et vos déplacements restent confidentiels.</p>
        </div>
        <figure className="cabin-detail">
          <Photo name="s-console" sizes="(max-width: 1023px) 56vw, 24vw" className="aspect-[3/4]" focus="50% 62%" />
          <figcaption className="small text-granit">Console centrale et siège passager.</figcaption>
        </figure>
      </div>

      <div className="wrap pb-[clamp(4.5rem,9vw,8.5rem)]">
        <h2 className="display-md">Combien de personnes attendez-vous&nbsp;?</h2>
        <ul className="seats" data-reveal>
          {sizes.map((s) => (
            <li key={s.id}>
              <Link href={`/reservation?vehicule=${s.id}`} className="seat trace-row group">
                <span className="seat-figure" style={{ fontStretch: s.width }}>
                  <span className="sr-only">Jusqu’à </span>{s.max}
                </span>
                <span className="seat-label">
                  <span>
                    {s.who}
                    <span className="block text-granit transition-colors duration-200 group-hover:text-encre">
                      <span className="sr-only">Réserver </span>{s.vehicle}
                    </span>
                  </span>
                  <ArrowRight aria-hidden size={20} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 ease-route group-hover:translate-x-1" />
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <div className="mt-10 grid gap-x-12 gap-y-4 lg:mt-14 lg:grid-cols-12 lg:items-end">
          <p className="max-w-[58ch] text-granit lg:col-span-7">
            Adresse exacte, entrée à utiliser, état de la route, marge pour le trafic&nbsp;: nous voyons ces détails avant de venir. Pour
            plusieurs navettes le même jour, nous préparons le plan des trajets avec vous.
          </p>
          <p className="flex flex-wrap gap-x-8 gap-y-1 lg:col-span-5 lg:justify-end">
            <TextLink href="/transport-sur-mesure">Organiser un événement</TextLink>
            <TextLink href="/flotte">Voir la flotte</TextLink>
          </p>
        </div>
      </div>
    </section>
  );
}
