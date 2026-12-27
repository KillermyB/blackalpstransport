import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";

/**
 * La durée d'une offre, à la manière d'une story : pendant que la page défile, les vingt-quatre heures s'éteignent
 * de gauche à droite, avec leur trait à 24 crans, et la nuit gagne la photo. « 24 heures » reste écrit et lisible :
 * c'est une durée, pas le temps qu'il reste. Rien que du CSS lié au défilement ; sans lui, tout reste allumé.
 */
export function Stories({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="lm-stories" className="lm-day bg-laque text-neige">
      <div className="lm-day-stage">
        <div className="lm-day-car">
          <Photo lang={lang} name="v-automne-profil" focus="var(--focus)" quality={82} sizes="(max-width: 1023px) 112vw, 62vw" className="h-full w-full bg-transparent" />
        </div>
        <span aria-hidden className="lm-dusk" />
        <div className="wrap lm-day-body">
          <div className="lm-hours">
            <h2 id="lm-stories" className="lm-24">{t("24\u00A0heures", "24\u00A0hours")}</h2>
            <span aria-hidden className="lm-ticks" />
            <div aria-hidden className="lm-lit">
              <span className="lm-24">{t("24\u00A0heures", "24\u00A0hours")}</span>
              <span className="lm-ticks" />
            </div>
          </div>
          <p className="lead lm-day-text">
            <span className="lm-day-start">{t("Chaque offre paraît en\u00A0story Instagram,", "Each offer appears as an\u00A0Instagram story,")}</span>{" "}
            <span className="lm-day-end">{t("puis disparaît le\u00A0lendemain.", "then disappears the\u00A0next\u00A0day.")}</span>
          </p>
          <ButtonLink href={site.instagram} variant="ghost" className="mt-7">
            {t("Suivre", "Follow")} {site.instagramHandle} <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </ButtonLink>
        </div>
      </div>
    </section>
  );
}
