import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "@/components/ui/road-reveal.css";
import "./story.css";

/** La phrase de la maison sur toute la largeur, puis Emi, vue d'abord entre les deux lames du logo, et l'histoire en deux lignes au pied de la photo. */
export function Story({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="histoire-titre" className="story bg-givre">
      <blockquote data-reveal className="story-quote">
        <p>
          <span className="story-line">{t("«\u00A0Chaque trajet compte.", "“Every journey matters.")}</span>{" "}
          <span className="story-line">{t("Chaque client aussi.\u00A0»", "So does every client.”")}</span>
        </p>
      </blockquote>
      <figure className="story-photo">
        <Photo lang={lang} name="emi" focus="50% 64%" quality={82} sizes="(max-width: 767px) 92vw, 62vw" className="story-frame road-reveal" />
      </figure>
      <div className="story-text">
        <h2 id="histoire-titre" className="display-md">{t("Une entreprise familiale, de\u00A0père à\u00A0fille", "A family business, from father to\u00A0daughter")}</h2>
        <div>
          <p>{t("En 2026, Emi a repris l’entreprise de son père.", "In 2026, Emi took over her father’s business.")}</p>
          <ButtonLink href="/notre-histoire" variant="outline" className="mt-6">{t("Lire notre histoire", "Read our story")}</ButtonLink>
        </div>
      </div>
    </section>
  );
}
