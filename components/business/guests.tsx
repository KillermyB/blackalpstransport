import { Photo } from "@/components/ui/photo";
import { NameBoard } from "./name-board-form";

/** L'accueil d'un invité : le panneau que le visiteur écrit lui-même, à côté de la Classe S devant le terminal. */
export function Guests() {
  return (
    <section data-own-actions aria-labelledby="invites" className="bg-neige">
      <div className="wrap guests">
        <div className="guests-text">
          <h2 id="invites" className="display-xl" data-reveal>L’accueil de vos&nbsp;invités</h2>
          <p className="lead max-w-[30ch]">Nous allons les chercher et nous les conduisons jusqu’à vous.</p>
        </div>
        <Photo name="s-aviation" sizes="(max-width: 1023px) 94vw, 36vw" className="guests-photo rounded-card" focus="40% 58%" />
        <div className="guests-ask">
          <h3 id="panneau" className="display-md">Souhaitez-vous que le chauffeur attende avec un&nbsp;panneau&nbsp;?</h3>
          <p className="text-granit">Écrivez le nom directement dessus.</p>
        </div>
        <NameBoard />
      </div>
    </section>
  );
}
