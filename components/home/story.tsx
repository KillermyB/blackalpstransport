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
        <h2 id="histoire-titre" className="display-md">Une entreprise familiale, de&nbsp;père en&nbsp;fille</h2>
        <div>
          <dl className="story-dates">
            <div>
              <dt className="story-year">2014</dt>
              <dd>Le père d’Emi se met à son compte. Il&nbsp;a aujourd’hui plus de vingt ans de métier.</dd>
            </div>
            <div>
              <dt className="story-year">2026</dt>
              <dd>Emi reprend l’entreprise et lui donne le nom de Black&nbsp;Alps&nbsp;Transport.</dd>
            </div>
          </dl>
          <ButtonLink href="/notre-histoire" variant="outline" className="mt-7">Lire notre histoire</ButtonLink>
        </div>
      </div>
    </section>
  );
}
