import { Photo } from "@/components/ui/photo";

/** Dernière double page : le Valais bord à bord, puis la phrase de la maison, dite à mi-voix. */
export function Closing() {
  return (
    <section className="bg-neige">
      <figure>
        <Photo name="sprinter-coteaux" focus="50% 31%" sizes="100vw" className="aspect-[4/5] sm:aspect-[4/3] max-h-[80rem] w-full" />
        <figcaption className="small wrap pt-3 text-granit">Le Sprinter, jusqu’à 16&nbsp;passagers.</figcaption>
      </figure>
      <div className="wrap grid gap-x-12 gap-y-4 pb-20 pt-14 lg:grid-cols-12 lg:items-baseline lg:pb-28 lg:pt-20">
        <p className="display-lg max-sm:text-[6.4vw] lg:col-span-7">
          Chaque trajet compte. <br />
          Chaque client aussi.
        </p>
        <p className="lead max-w-[36ch] text-granit lg:col-span-5 xl:col-span-4 xl:col-start-9">
          C’est la phrase de la maison, pour un vol à prendre comme pour un trajet en fauteuil roulant.
        </p>
      </div>
    </section>
  );
}
