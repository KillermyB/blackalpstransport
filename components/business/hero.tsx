import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./business.css";

/** La portière est ouverte : la photo s'écarte comme elle, et le titre passe de la voiture au noir. */
export function BusinessHero() {
  return (
    <section className="biz-hero bg-laque text-neige">
      <div className="biz-door">
        <Photo name="s-porte-ouverte" priority quality={82} sizes="(max-width: 1023px) 100vw, 64vw" className="h-full" />
        <div aria-hidden className="biz-shade" />
      </div>
      <h1 className="biz-title">
        <span className="biz-title-start">Vos rendez-vous</span>{" "}
        <span className="biz-title-end">d’affaires, avec un chauffeur privé en&nbsp;Valais</span>
      </h1>
      <div className="biz-side">
        <p className="lead max-w-[38ch] text-neige/85">
          Une Mercedes Classe&nbsp;S pour vous ou pour vos invités, en Valais et dans toute la&nbsp;Suisse.
        </p>
        <div className="biz-actions">
          <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe S</ButtonLink>
          <ButtonLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" variant="ghost">Demander une journée</ButtonLink>
        </div>
      </div>
    </section>
  );
}
