import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./outings.css";

/** Excursions et groupes : une route de forêt, et un chauffeur pour la journée. */
export function Outings() {
  return (
    <section id="sorties" data-own-actions aria-labelledby="sorties-titre" className="outings scroll-mt-20 bg-laque text-neige">
      <div data-reveal className="outings-text">
        <h2 id="sorties-titre" className="display-xl max-w-[13ch]">Excursions et sorties en groupe</h2>
        <div>
          <p className="lead max-w-[34ch] text-neige/80">
            Vous choisissez la destination et les arrêts, le chauffeur reste avec vous. Jusqu’à 16&nbsp;passagers.
          </p>
          <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow" className="mt-7">Réserver une sortie</ButtonLink>
        </div>
      </div>
      <Photo name="sprinter-foret" quality={82} focus="50% 80%" sizes="(max-width: 767px) 100vw, 66vw" className="outings-main bg-transparent!" />
    </section>
  );
}
