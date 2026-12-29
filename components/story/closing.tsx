import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "@/components/ui/road-reveal.css";
import "./story.css";

/** Dernière image : la Classe S repart vers la montagne. On la voit d'abord entre les deux lames du logo ; la photo sort du noir et y retourne, la phrase posée sur la route. */
export function Closing({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section className="closing bg-laque text-neige">
      <Photo lang={lang} name="s-route" focus="50% 40%" quality={82} sizes="(max-width: 767px) 100vw, 64vw" className="closing-photo road-reveal" />
      <p className="wrap closing-words">
        {t("Chaque trajet compte.", "Every journey matters.")} <br />
        {t("Chaque client aussi.", "So does every client.")}
      </p>
    </section>
  );
}
