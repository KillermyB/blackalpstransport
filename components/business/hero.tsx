import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./business.css";

/** De face et au milieu, comme une voiture qui vient vous chercher : le titre est écrit sur le capot. */
export function BusinessHero() {
  return (
    <section className="biz-hero bg-laque text-neige">
      <div className="biz-hero-photo">
        <Photo name="s-face" focus="50% 18%" priority quality={82} sizes="(max-width: 1023px) 125vw, 58vw" className="h-full" />
        <div aria-hidden className="biz-hero-shade" />
      </div>
      <h1 className="biz-title">
        <span className="biz-title-start">Chauffeur privé pour vos</span>{" "}
        <span className="biz-title-main">déplacements <span className="block">d’affaires</span></span>
      </h1>
      <div className="wrap biz-hero-foot">
        <p className="lead text-balance">En Valais et dans toute la Suisse, pour vous ou pour vos&nbsp;invités.</p>
        <div className="biz-hero-actions">
          <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe&nbsp;S</ButtonLink>
          <ButtonLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" variant="ghost">Demander une journée</ButtonLink>
        </div>
      </div>
    </section>
  );
}
