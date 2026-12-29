import { ButtonLink } from "@/components/ui/button";
import { pick, type Lang } from "@/lib/i18n";
import { reviewsIn } from "@/lib/reviews";
import { Quote, SampleNote } from "./quote";
import "./reviews.css";

/** Accueil : le dernier avis en grand, les deux précédents à côté. */
export function ReviewsTeaser({ lang }: { lang: Lang }) {
  const t = pick(lang);
  const { sample, items } = reviewsIn(lang);
  const [first, ...others] = items.slice(0, 3);
  return (
    <section aria-labelledby="avis-titre" className="bg-neige">
      <div className="wrap pb-[clamp(4rem,7vw,6.75rem)]">
        <div className="border-t border-encre/15 pt-[clamp(3rem,5vw,4.5rem)]">
          <h2 id="avis-titre" data-reveal className="display-md text-granit">{t("Ce que disent nos clients", "What our clients say")}</h2>
          <div data-reveal className="avis-trio" data-alone={others.length === 0 || undefined}>
            <Quote lang={lang} review={first} size="display-lg" />
            {others.length > 0 && <div className="avis-others">{others.map((r) => <Quote key={r.texte} lang={lang} review={r} size="display-md" />)}</div>}
          </div>
          <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4">
            <ButtonLink href="/avis" variant="outline">{t("Laisser un avis", "Leave a review")}</ButtonLink>
            {sample && <SampleNote lang={lang} />}
          </div>
        </div>
      </div>
    </section>
  );
}
