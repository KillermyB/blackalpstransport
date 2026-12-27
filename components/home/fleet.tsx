import Link from "@/components/ui/link";
import { typo, withArticle } from "@/components/fleet/details";
import { StarryCeiling } from "@/components/fleet/starry-ceiling";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import "./fleet.css";

/** Un véhicule : sa photo, son nom, sa capacité, et un seul lien au clavier vers sa présentation. */
function Card({ lang, id, className, photo, focus, sizes }: { lang: Lang; id: VehicleId; className: string; photo: PhotoName; focus: string; sizes: string }) {
  const v = vehicleById(id, lang);
  const href = `/flotte#${id}`;
  return (
    <article data-reveal className={className}>
      <Link href={href} tabIndex={-1} aria-hidden="true" className="fleet-photo-link">
        <Photo lang={lang} name={photo} focus={focus} quality={82} sizes={sizes} className="fleet-photo rounded-card" />
      </Link>
      <div className="fleet-text">
        <h3 className="display-lg">{v.name}</h3>
        <p className="mt-2 text-brume">{typo(v.capacity)}</p>
        <ButtonLink href={href} variant="ghost" className="mt-6">{pick(lang)("Voir", "See")} {withArticle(id, lang)}</ButtonLink>
      </div>
    </article>
  );
}

/**
 * Une seule nuit : l'habitacle de la Classe V, plafond éteint, se fond dans le noir par le haut et par le bas ;
 * les trois autres véhicules suivent sans changer de fond.
 */
export function Fleet({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="flotte-titre" className="fleet bg-laque text-neige">
      <article className="fleet-van">
        <h2 id="flotte-titre" className="fleet-heading display-md text-brume">{t("Notre flotte Mercedes, de la berline au minibus", "Our Mercedes fleet, from saloon to minibus")}</h2>
        <h3 className="fleet-van-name"><span className="sr-only">Mercedes </span>{t("Classe V", "V-Class")}</h3>
        <StarryCeiling className="fleet-ceiling" sizes="100vw" />
        <div className="fleet-van-text">
          <p>{typo(vehicleById("classe-v", lang).capacity)}</p>
          <ButtonLink href="/flotte#classe-v" variant="ghost">{t("Voir", "See")} {withArticle("classe-v", lang)}</ButtonLink>
        </div>
      </article>

      <div className="fleet-others wrap">
        <Card lang={lang} id="classe-s" className="fleet-s" photo="s-porte-ouverte" focus="50% 62%" sizes="(max-width: 767px) 92vw, 60vw" />
        <Card lang={lang} id="sprinter" className="fleet-bus" photo="sprinter-hiver" focus="50% 65%" sizes="(max-width: 767px) 92vw, 52vw" />
        <Card lang={lang} id="pmr" className="fleet-pmr" photo="pmr-exterieur" focus="60% 58%" sizes="(max-width: 767px) 92vw, 36vw" />
      </div>
    </section>
  );
}
