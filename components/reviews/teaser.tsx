import { ButtonLink } from "@/components/ui/button";
import { pick, type Lang } from "@/lib/i18n";
import { happyClients } from "@/lib/reviews";
import { GoogleScore } from "./google-score";
import { Reel } from "./reel";
import "./reviews.css";

/** Accueil : le nombre de clients en grand, les avis qui défilent un par un à côté, rien d'autre. */
export function ReviewsTeaser({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="avis-titre" className="bg-neige">
      <div className="wrap pb-[clamp(4rem,7vw,6.75rem)]">
        <div data-reveal className="avis-home">
          <h2 id="avis-titre">
            <span className="avis-count nums">+{happyClients}</span>{" "}
            <span className="display-md block">{t("clients satisfaits", "happy clients")}</span>
          </h2>
          <div>
            <Reel lang={lang} short />
            <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/avis" variant="outline">{t("Laisser un avis", "Leave a review")}</ButtonLink>
              <GoogleScore lang={lang} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
