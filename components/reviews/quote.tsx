import { localeOf, pick, type Lang } from "@/lib/i18n";
import type { ShownReview } from "@/lib/reviews";
import { Stars } from "./stars";

/** Un avis : les étoiles, les mots du client, puis son prénom, et son trajet ou la source. `short` : sur téléphone, l'extrait seul. */
export function Quote({ lang, review, size, short }: { lang: Lang; review: ShownReview; size: string; short?: boolean }) {
  // Les guillemets sont ceux de la langue de l'avis, pas de la page.
  const [open, close] = pick(review.langue)(["«\u00A0", "\u00A0»"], ["“", "”"]);
  const extrait = short && review.extrait;
  return (
    <figure>
      <Stars note={review.note} lang={lang} />
      <blockquote lang={review.langue === lang ? undefined : localeOf[review.langue]} className={`mt-5 ${size}`}>
        {extrait && <p className="md:hidden">{open}{extrait}{close}</p>}
        <p className={`whitespace-pre-line break-words ${extrait ? "max-md:hidden" : ""}`}>{open}{review.texte}{close}</p>
      </blockquote>
      <figcaption className="mt-4">
        <span className="font-medium">{review.prenom}</span>
        {review.detail && <span className="text-granit">, {review.detail}</span>}
      </figcaption>
    </figure>
  );
}
