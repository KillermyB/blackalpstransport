import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./story.css";

/** La phrase de la maison sur toute la largeur, puis Emi sur la route, et l'histoire en deux lignes au pied de la photo. */
export function Story() {
  return (
    <section aria-labelledby="histoire-titre" className="story bg-givre">
      <blockquote data-reveal className="story-quote">
        <p>
          <span className="story-line">«&nbsp;Chaque trajet compte.</span>{" "}
          <span className="story-line">Chaque client aussi.&nbsp;»</span>
        </p>
      </blockquote>
      <figure className="story-photo">
        <Photo name="emi" focus="50% 64%" quality={82} sizes="(max-width: 767px) 92vw, 62vw" className="story-frame" />
      </figure>
      <div className="story-text">
        <h2 id="histoire-titre" className="display-md">Une entreprise familiale, de&nbsp;père en&nbsp;fille</h2>
        <div>
          <p>En 2026, Emi a repris l’entreprise de son père.</p>
          <ButtonLink href="/notre-histoire" variant="outline" className="mt-6">Lire notre histoire</ButtonLink>
        </div>
      </div>
    </section>
  );
}
