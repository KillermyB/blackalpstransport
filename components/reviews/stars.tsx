import { pick, type Lang } from "@/lib/i18n";
import { outOfFive } from "./message";

/** Une étoile à cinq branches dans un carré de 24. */
export const STAR = "M12 2.6l2.9 5.9 6.5.95-4.7 4.58 1.1 6.47L12 17.45 6.2 20.5l1.1-6.47L2.6 9.45l6.5-.95z";

/** La note d'un avis. Sans note, c'est un exemple : cinq étoiles vides, et rien à lire. */
export function Stars({ note, lang, className = "" }: { note?: number; lang: Lang; className?: string }) {
  const label = note && `${pick(lang)("Note\u00A0:", "Rating:")} ${outOfFive(note, lang)}`;
  return (
    <svg viewBox="0 0 128 24" className={`h-5 w-auto ${className}`} fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinejoin="round" {...(label ? { role: "img", "aria-label": label } : { "aria-hidden": true })}>
      {[0, 1, 2, 3, 4].map((i) => <path key={i} d={STAR} transform={`translate(${i * 26} 0)`} fill={note && i < note ? "currentColor" : "none"} />)}
    </svg>
  );
}
