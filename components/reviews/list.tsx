import { pick, type Lang } from "@/lib/i18n";
import { GoogleScore } from "./google-score";
import { Reel } from "./reel";
import "./reviews.css";

/** Tous les avis, sur une ligne qui défile jusqu'au bord de l'écran, le plus récent en tête. */
export function ReviewList({ lang }: { lang: Lang }) {
  return (
    <section aria-labelledby="avis-titre" className="overflow-hidden bg-neige">
      <div className="wrap section-y">
        <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 sm:pr-32">
          <h2 id="avis-titre" className="display-lg max-w-[12ch]">{pick(lang)("Ce que disent nos clients", "What our clients say")}</h2>
          <GoogleScore lang={lang} />
        </div>
        <Reel lang={lang} wide />
      </div>
    </section>
  );
}
