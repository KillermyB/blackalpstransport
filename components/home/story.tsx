import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import "./story.css";

/** La phrase de la maison sur toute la largeur, puis Emi et la route jusqu'au bord de la page. */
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
        <Photo name="emi" focus="50% 64%" quality={82} sizes="(max-width: 767px) 100vw, 66vw" className="story-frame" />
      </figure>
      <div className="story-text">
        <h2 id="histoire-titre" className="display-md">Une entreprise familiale, de père en fille</h2>
        <div>
          <p>
            En 2026, Emi a repris l’entreprise de transport de son père et lui a donné le nom de Black Alps Transport.
          </p>
          <p className="mt-4">
            Son père a plus de vingt ans de métier. Il s’était mis à son compte en 2014.
          </p>
          <ButtonLink href="/notre-histoire" variant="outline" className="mt-7">Lire notre histoire</ButtonLink>
        </div>
      </div>
    </section>
  );
}
