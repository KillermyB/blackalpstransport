import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./business.css";

/** La Classe S devant le terminal de l'aviation d'affaires : la photo entière, le titre sur la façade, la voiture dégagée. */
export function BusinessHero() {
  return (
    <section data-own-actions className="biz-hero bg-laque text-neige">
      <div className="wrap biz-text">
        <h1 className="biz-title">
          <span className="biz-title-start">Chauffeur privé pour vos</span>{" "}
          <span className="biz-title-main">déplacements <span className="block">d’affaires</span></span>
        </h1>
        <div className="biz-hero-actions">
          <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe&nbsp;S</ButtonLink>
          <ButtonLink href="/reservation?type=mise-a-disposition&dureeHeures=10&vehicule=classe-s" variant="ghost">Réserver une journée</ButtonLink>
        </div>
      </div>
      <div className="biz-hero-photo">
        <div className="biz-plate">
          <Photo name="s-aviation" priority quality={82} sizes="max(100vw, 100vh)" focus="50% 74%" />
          <i aria-hidden className="biz-light" />
        </div>
      </div>
    </section>
  );
}
