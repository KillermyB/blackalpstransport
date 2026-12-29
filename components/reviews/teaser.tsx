import { ButtonLink } from "@/components/ui/button";
import { pick, type Lang } from "@/lib/i18n";
import { happyClients, reviewsIn } from "@/lib/reviews";
import { GoogleScore } from "./google-score";
import { Quote } from "./quote";
import "./reviews.css";

/** Accueil : le nombre de clients en grand, le dernier avis à côté, rien d'autre. */
export function ReviewsTeaser({ lang }: { lang: Lang }) {
  const t = pick(lang);
  const [latest] = reviewsIn(lang);
  return (
    <section aria-labelledby="avis-titre" className="bg-neige">
      <div className="wrap pb-[clamp(4rem,7vw,6.75rem)]">
        <div data-reveal className="avis-home border-t border-encre/15 pt-[clamp(3rem,5vw,4.5rem)]">
          <div>
            <h2 id="avis-titre">
              <span className="avis-count nums">+{happyClients.count}</span>{" "}
              <span className="display-md block">{t("clients satisfaits", "happy clients")}</span>
            </h2>
            {happyClients.sample && <p className="mt-2 text-granit">{t("Chiffre d’exemple", "Example figure")}</p>}
          </div>
          <div>
            {latest && <Quote lang={lang} review={latest} size="display-md" />}
            <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
              <ButtonLink href="/avis" variant="outline">{t("Laisser un avis", "Leave a review")}</ButtonLink>
              <GoogleScore lang={lang} />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
