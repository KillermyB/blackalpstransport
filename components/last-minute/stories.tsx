import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { site } from "@/lib/site";

/**
 * La durée d'une offre, à la manière d'une story : pendant que la page défile, les vingt-quatre heures s'éteignent
 * de gauche à droite, avec leur trait à 24 crans, et la nuit gagne la photo. « 24 heures » reste écrit et lisible :
 * c'est une durée, pas le temps qu'il reste. Rien que du CSS lié au défilement ; sans lui, tout reste allumé.
 */
export function Stories() {
  return (
    <section aria-labelledby="lm-stories" className="lm-day bg-laque text-neige">
      <div className="lm-day-stage">
        <div className="lm-day-car">
          <Photo name="v-automne-profil" focus="var(--focus)" quality={82} sizes="(max-width: 1023px) 112vw, 62vw" className="h-full w-full bg-transparent" />
        </div>
        <span aria-hidden className="lm-dusk" />
        <div className="wrap lm-day-body">
          <div className="lm-hours">
            <h2 id="lm-stories" className="lm-24">24&nbsp;heures</h2>
            <span aria-hidden className="lm-ticks" />
            <div aria-hidden className="lm-lit">
              <span className="lm-24">24&nbsp;heures</span>
              <span className="lm-ticks" />
            </div>
          </div>
          <p className="lead lm-day-text">
            <span className="lm-day-start">Chaque offre paraît en&nbsp;story Instagram,</span>{" "}
            <span className="lm-day-end">puis disparaît le&nbsp;lendemain.</span>
          </p>
          <ButtonLink href={site.instagram} variant="ghost" className="mt-7">
            Suivre {site.instagramHandle} <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
