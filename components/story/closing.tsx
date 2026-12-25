import { Photo } from "@/components/ui/photo";
import "./story.css";

/** Dernière image : la Classe S repart vers la montagne. La photo sort du noir et y retourne, la phrase posée sur la route. */
export function Closing() {
  return (
    <section className="closing bg-laque text-neige">
      <Photo name="s-route" focus="50% 40%" quality={82} sizes="(max-width: 767px) 100vw, 64vw" className="closing-photo" />
      <p className="wrap closing-words">
        Chaque trajet compte. <br />
        Chaque client aussi.
      </p>
    </section>
  );
}
