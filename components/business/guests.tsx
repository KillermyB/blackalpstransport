import { Photo } from "@/components/ui/photo";
import { NameBoard } from "./name-board-form";

/** L'accueil d'un invité : la Classe S devant le terminal, et le panneau que le visiteur écrit lui-même. */
export function Guests() {
  return (
    <section aria-labelledby="invites" className="guests bg-neige">
      <div className="guests-grid">
        <div className="guests-text">
          <h2 id="invites" className="display-xl" data-reveal>L’accueil de vos invités</h2>
          <p className="lead mt-6 max-w-[34ch]">Nous allons les chercher et nous les conduisons jusqu’à vous.</p>
          <h3 id="panneau" className="display-md mt-10 max-w-[24ch] lg:mt-16">
            Souhaitez-vous que le chauffeur attende avec un&nbsp;panneau&nbsp;?
          </h3>
          <p className="mt-3 max-w-[44ch] text-granit">Écrivez le nom directement dessus.</p>
        </div>
        <div className="guests-photo">
          <Photo name="s-aviation" sizes="(max-width: 1023px) 100vw, 46vw" className="guests-frame" focus="42% 78%" />
        </div>
        <NameBoard />
      </div>
    </section>
  );
}
