import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./business.css";

/** De face et au milieu, comme une voiture qui vient vous chercher : elle sort de la nuit, le titre écrit sur le capot. */
export function BusinessHero() {
  return (
    <section data-own-actions className="biz-hero bg-laque text-neige">
      <div className="biz-hero-photo">
        <Photo name="s-face" priority quality={82} sizes="(max-width: 56rem) 100vw, 56rem" className="h-full" />
        <div aria-hidden className="biz-hero-shade" />
        <i aria-hidden className="biz-light" />
        <i aria-hidden className="biz-light" />
        <div aria-hidden className="biz-hero-night" />
      </div>
      <h1 className="biz-title">
        <span className="biz-title-start">Chauffeur privé pour vos</span>{" "}
        <span className="biz-title-main">déplacements <span className="block">d’affaires</span></span>
      </h1>
      <div className="wrap biz-hero-actions">
        <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe&nbsp;S</ButtonLink>
        <ButtonLink href="/reservation?type=mise-a-disposition&dureeHeures=10&vehicule=classe-s" variant="ghost">Réserver une journée</ButtonLink>
      </div>
    </section>
  );
}
