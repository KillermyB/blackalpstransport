import { addDays, fromZurich, toZurich, type LocalDate, type LocalTime } from "@/components/booking/dates";
import { bookingConfig } from "@/lib/booking/config";

/** À quelle heure partir pour prendre un avion. Fonctions pures, en heure suisse. */

const MINUTE = 60_000;
/** Jour sans changement d'heure, pour compter tant que la date du vol n'est pas connue. */
const ANY_DAY = "2001-01-10";

/** Marges proposées entre l'arrivée à l'aéroport et le décollage, en minutes. */
export const margins = [90, 120, 180] as const;

export type Moment = { ms: number; date: LocalDate; time: LocalTime; /** Le jour précédant le vol */ eve: boolean };
export type Pickup = {
  departure: Moment;
  arrival: Moment;
  takeoff: Moment;
  /** Minutes réellement disponibles sur place : la marge choisie, plus l'arrondi */
  wait: number;
};

/**
 * Le départ est ramené au quart d'heure précédent, le pas du formulaire de réservation :
 * l'arrondi allonge toujours la marge, il ne la réduit jamais. Le calcul se fait en temps
 * réel, donc juste aussi la nuit d'un changement d'heure. `null` si l'heure est incomplète.
 */
export function planPickup(o: { minutes: number; margin: number; takeoff: string; date?: string }): Pickup | null {
  if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(o.takeoff)) return null;
  const day = o.date || ANY_DAY;
  // Une heure sautée au printemps (2 h 30) se lit une heure plus tard.
  const flight = fromZurich(day, o.takeoff) ?? fromZurich(day, `03:${o.takeoff.slice(3)}`);
  if (flight === null) return null;
  const step = bookingConfig.stepMinutes * MINUTE;
  const start = Math.floor((flight - (o.minutes + o.margin) * MINUTE) / step) * step;
  const end = start + o.minutes * MINUTE;
  const moment = (ms: number): Moment => {
    const at = toZurich(ms);
    return { ms, ...at, eve: at.date < day };
  };
  return { departure: moment(start), arrival: moment(end), takeoff: moment(flight), wait: (flight - end) / MINUTE };
}

/** Ce qui empêche une demande en ligne à cette date ; `null` si tout va bien. */
export function pickupIssue(departure: Moment, now: number): "past" | "soon" | "far" | null {
  if (departure.ms < now) return "past";
  if (departure.ms < now + bookingConfig.minNoticeHours * 60 * MINUTE) return "soon";
  return departure.date >= addDays(toZurich(now).date, bookingConfig.maxDaysAhead) ? "far" : null;
}
