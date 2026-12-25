import { Photo } from "@/components/ui/photo";

/** La place du passager : une photo, une phrase. */
export function Interior() {
  return (
    <section className="cabin bg-neige">
      <Photo name="s-interieur-arriere" sizes="(max-width: 1023px) 100vw, 60vw" className="cabin-frame" focus="50% 58%" />
      <div className="cabin-text">
        <h2 className="display-xl" data-reveal>Travailler ou se reposer</h2>
        <p className="lead mt-6 max-w-[30ch] text-granit">Ce que vous dites à bord ne regarde que&nbsp;vous.</p>
      </div>
    </section>
  );
}
