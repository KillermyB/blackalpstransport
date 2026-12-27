import { NameBoard } from "./name-board-form";

/** L'accueil d'un invité : les champs d'un côté, de l'autre le panneau que le visiteur écrit lui-même. */
export function Guests() {
  return (
    <section data-own-actions aria-labelledby="invites" className="bg-neige">
      <div className="wrap guests">
        <div className="guests-text">
          <h2 id="invites" className="display-xl" data-reveal>L’accueil de vos&nbsp;invités</h2>
          <p id="panneau" className="lead max-w-[34ch]">Souhaitez-vous que le chauffeur les attende avec un panneau&nbsp;? Écrivez le nom directement dessus.</p>
        </div>
        <NameBoard />
      </div>
    </section>
  );
}
