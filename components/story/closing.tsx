import { Photo } from "@/components/ui/photo";
import "./story.css";

/** Dernière double page : le Valais bord à bord, puis la phrase de la maison. */
export function Closing() {
  return (
    <section className="bg-neige">
      <figure>
        <Photo name="sprinter-coteaux" focus="50% 31%" sizes="100vw" className="aspect-[4/5] sm:aspect-[4/3] max-h-[80rem] w-full" />
        <figcaption className="small wrap pt-3 text-granit">Sprinter devant des vignes d’automne et des sommets.</figcaption>
      </figure>
      <div className="wrap pb-24 pt-16 lg:pb-32 lg:pt-24">
        <blockquote className="house-line">
          <p>
            <span className="block">«&nbsp;Chaque trajet compte.</span>{" "}
            <span className="block lg:text-right">Chaque client aussi.&nbsp;»</span>
          </p>
        </blockquote>
        <p className="mt-8 max-w-[34ch] text-granit lg:mt-10">
          C’est la phrase de la maison, pour un vol à prendre comme pour un trajet en fauteuil roulant.
        </p>
      </div>
    </section>
  );
}
