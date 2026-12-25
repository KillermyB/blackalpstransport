import { Photo } from "@/components/ui/photo";

/** Dernière double page : le Valais bord à bord, puis la phrase de la maison. */
export function Closing() {
  return (
    <section className="bg-neige">
      <figure>
        <Photo name="sprinter-coteaux" focus="50% 31%" sizes="100vw" className="aspect-[4/5] sm:aspect-[4/3] max-h-[80rem] w-full" />
      </figure>
      <div className="wrap pb-20 pt-14 lg:pb-28 lg:pt-20">
        <p className="display-lg max-sm:text-[6.4vw]">
          Chaque trajet compte. <br />
          Chaque client aussi.
        </p>
      </div>
    </section>
  );
}
