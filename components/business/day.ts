import { formatTime } from "@/components/booking/dates";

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

const clock = (min: number) => `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
export const hourLabel = (min: number) => (min === LAST ? "Minuit" : formatTime(clock(min)));
/** Heures entières à réserver : une demi-heure entamée compte. */
export const hoursOf = ({ start, end }: Day) => Math.ceil((end - start) / 60);

export const steps = Array.from({ length: (LAST - FIRST) / STEP + 1 }, (_, i) => FIRST + i * STEP);

/** Minuit tombe le lendemain : cette heure de retour se choisit avec son jour, dans la réservation. */
export const returnHref = ({ start, end }: Day) =>
  `/reservation?type=aller-retour&heure=${clock(start)}${end < LAST ? `&retourHeure=${clock(end)}` : ""}`;
export const charterHref = (day: Day) => `/reservation?type=mise-a-disposition&heure=${clock(day.start)}&dureeHeures=${hoursOf(day)}`;
