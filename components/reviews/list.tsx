import { pick, type Lang } from "@/lib/i18n";
import { reviewsIn } from "@/lib/reviews";
import { Quote, SampleNote } from "./quote";
import "./reviews.css";

/** Tous les avis, l'un sous l'autre, le plus récent en tête. */
export function ReviewList({ lang }: { lang: Lang }) {
  const { sample, items } = reviewsIn(lang);
  return (
    <section aria-labelledby="avis-titre" className="bg-neige">
      <div className="wrap section-y grid gap-x-6 gap-y-10 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <h2 id="avis-titre" className="display-lg max-w-[12ch]">{pick(lang)("Ce que disent nos clients", "What our clients say")}</h2>
          {sample && <div className="mt-4"><SampleNote lang={lang} /></div>}
        </div>
        <ul className="lg:col-span-7 lg:col-start-6">
          {items.map((r) => (
            <li key={r.texte} data-reveal className="border-t border-encre/15 py-8 first:border-t-0 first:pt-0 lg:py-10 lg:first:pt-2">
              <Quote lang={lang} review={r} size="display-md" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
