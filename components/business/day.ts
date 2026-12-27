import { formatTime } from "@/components/booking/dates";
import { pick, type Lang } from "@/lib/i18n";

/** La journée du visiteur, en minutes depuis minuit. Fonctions pures. */

export type Day = { start: number; end: number };

/** L'échelle va de 5 h à minuit ; la réservation en ligne accepte de 2 à 14 heures. */
export const FIRST = 5 * 60;
export const LAST = 24 * 60;
export const STEP = 30;
const SHORTEST = 2 * 60;
const LONGEST = 14 * 60;

const between = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n));

/** L'heure qu'on change est respectée ; l'autre suit si la journée devient trop courte ou trop longue. */
export function moveStart(day: Day, to: number): Day {
  const start = between(to, FIRST, LAST - SHORTEST);
  return { start, end: between(day.end, start + SHORTEST, Math.min(LAST, start + LONGEST)) };
}
export function moveEnd(day: Day, to: number): Day {
  const end = between(to, FIRST + SHORTEST, LAST);
  return { start: between(day.start, Math.max(FIRST, end - LONGEST), end - SHORTEST), end };
}

const clock = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const hourLabel = (min: number, lang: Lang = "fr") => (min === LAST ? pick(lang)("Minuit", "Midnight") : formatTime(clock(min), lang));
/** La réservation en ligne compte en heures entières : la voiture reste alors jusqu'à `stayEnd`, écrit sur le schéma. */
export const hoursOf = ({ start, end }: Day) => Math.ceil((end - start) / 60);
export const stayEnd = (day: Day) => day.start + hoursOf(day) * 60;

export const steps = Array.from({ length: (LAST - FIRST) / STEP + 1 }, (_, i) => FIRST + i * STEP);

/** Les deux liens demandent la Classe S, comme le reste de la page. */
const reserve = (day: Day, query: string) => `/reservation?vehicule=classe-s&heure=${clock(day.start)}&${query}`;
/** Minuit tombe le lendemain : cette heure de retour se choisit avec son jour, dans la réservation. */
export const returnHref = (day: Day) => reserve(day, `type=aller-retour${day.end < LAST ? `&retourHeure=${clock(day.end)}` : ""}`);
export const charterHref = (day: Day) => reserve(day, `type=mise-a-disposition&dureeHeures=${hoursOf(day)}`);
