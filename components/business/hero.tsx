import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "./business.css";

/** La Classe S devant le terminal de l'aviation d'affaires : la photo entière, le titre sur la façade, la voiture dégagée. */
export function BusinessHero({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section data-own-actions className="biz-hero bg-laque text-neige">
      <div className="wrap biz-text">
        <h1 className="biz-title">
          <span className="biz-title-start">{t("Chauffeur privé pour vos", "A private chauffeur for your")}</span>{" "}
          <span className="biz-title-main">{t("déplacements", "business")} <span className="block">{t("d’affaires", "travel")}</span></span>
        </h1>
        <div className="biz-hero-actions">
          <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">{t("Réserver la Classe\u00A0S", "Book the S-Class")}</ButtonLink>
          <ButtonLink href="/reservation?type=mise-a-disposition&dureeHeures=10&vehicule=classe-s" variant="ghost">{t("Réserver une journée", "Book a full day")}</ButtonLink>
        </div>
      </div>
      <div className="biz-hero-photo">
        <div className="biz-plate">
          <Photo lang={lang} name="s-aviation" priority quality={82} sizes="max(100vw, 100vh)" focus="50% 74%" />
          <i aria-hidden className="biz-light" />
        </div>
      </div>
    </section>
  );
}
