import { pick, type Lang } from "@/lib/i18n";
import { NameBoard } from "./name-board-form";

/** L'accueil d'un invité : les champs d'un côté, de l'autre le panneau que le visiteur écrit lui-même. */
export function Guests({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section data-own-actions aria-labelledby="invites" className="bg-neige">
      <div className="wrap guests">
        <div className="guests-text">
          <h2 id="invites" className="display-xl" data-reveal>{t("L’accueil de vos\u00A0invités", "Welcoming your\u00A0guests")}</h2>
          <p id="panneau" className="lead max-w-[34ch]">{t(<>Un panneau à leur nom à l’arrivée&nbsp;? <span className="whitespace-nowrap">Écrivez-le</span> directement&nbsp;dessus.</>, <>A sign with their name on arrival? Write it straight onto the&nbsp;board.</>)}</p>
        </div>
        <NameBoard />
      </div>
    </section>
  );
}
