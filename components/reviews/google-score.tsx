import type { Lang } from "@/lib/i18n";
import { googleListing, googleScore } from "@/lib/reviews";

/** La note de la fiche Google, avec le lien pour lire tous les avis. */
export const GoogleScore = ({ lang }: { lang: Lang }) => (
  <a
    href={googleListing.href} target="_blank" rel="noopener noreferrer"
    className="nums inline-flex min-h-11 items-center underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 ease-route hover:decoration-current"
  >
    {googleScore(lang)}
  </a>
);
