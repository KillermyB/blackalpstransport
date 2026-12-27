import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "./outings.css";

/** Excursions et groupes : une route de forêt, et un chauffeur pour la journée. */
export function Outings({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section id="sorties" data-own-actions aria-labelledby="sorties-titre" className="outings scroll-mt-20 bg-laque text-neige">
      <div data-reveal className="outings-text">
        <h2 id="sorties-titre" className="display-xl max-w-[13ch]">{t("Excursions et sorties en groupe", "Day trips and group outings")}</h2>
        <div>
          <p className="lead max-w-[34ch] text-neige/80">
            {t(
              "Vous choisissez la destination et les arrêts, le chauffeur reste avec vous. Jusqu’à 16\u00A0passagers.",
              "You choose the destination and the stops, the chauffeur stays with you. Up to 16\u00A0passengers.",
            )}
          </p>
          <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow" className="mt-7">{t("Réserver une sortie", "Book an outing")}</ButtonLink>
        </div>
      </div>
      <Photo lang={lang} name="sprinter-foret" quality={82} focus="50% 80%" sizes="(max-width: 767px) 100vw, 66vw" className="outings-main bg-transparent!" />
    </section>
  );
}
