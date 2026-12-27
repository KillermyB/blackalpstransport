import { Photo } from "@/components/ui/photo";

/** La place du passager : une photo nette, une phrase. */
export function Interior() {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap cabin">
        <Photo name="s-interieur-arriere" sizes="(max-width: 1023px) 94vw, 56vw" className="cabin-frame rounded-card" focus="50% 58%" />
        <div className="cabin-text">
          <h2 className="display-xl" data-reveal>Travailler ou se&nbsp;reposer</h2>
          <p className="lead mt-6 max-w-[30ch] text-neige/80">Ce que vous dites à bord ne regarde que&nbsp;vous.</p>
        </div>
      </div>
    </section>
  );
}
