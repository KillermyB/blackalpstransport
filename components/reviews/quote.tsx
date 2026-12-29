import { localeOf, pick, type Lang } from "@/lib/i18n";
import type { ShownReview } from "@/lib/reviews";
import { Stars } from "./stars";

/** Un avis : les étoiles, les mots du client, puis son prénom et son trajet. */
export function Quote({ lang, review, size }: { lang: Lang; review: ShownReview; size: string }) {
  // Les guillemets sont ceux de la langue de l'avis, pas de la page.
  const [open, close] = pick(review.langue)(["«\u00A0", "\u00A0»"], ["“", "”"]);
  return (
    <figure>
      <Stars note={review.note} lang={lang} />
      <blockquote lang={review.langue === lang ? undefined : localeOf[review.langue]} className={`mt-5 ${size}`}>
        <p className="whitespace-pre-line break-words">{open}{review.texte}{close}</p>
      </blockquote>
      <figcaption className="mt-4">
        <span className="font-medium">{review.prenom}</span>
        {review.trajet && <span className="text-granit">, {review.trajet}</span>}
      </figcaption>
    </figure>
  );
}

/** Dit clairement que ce ne sont pas de vrais avis. */
export const SampleNote = ({ lang }: { lang: Lang }) => (
  <p className="text-granit">{pick(lang)("Exemples, en attendant les premiers avis.", "Examples, until the first reviews arrive.")}</p>
);
