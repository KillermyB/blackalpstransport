import { addDays, formatDate, formatTime, fromZurich, toZurich, type LocalDate, type LocalTime } from "@/components/booking/dates";
import { minutesAt } from "@/components/routes/trip";
import { bookingConfig } from "@/lib/booking/config";
import { pick, type Lang } from "@/lib/i18n";
import { destinations, origin, type Destination, type RoutePoint } from "@/lib/routes";

/** À quelle heure partir pour prendre un avion. Fonctions pures, en heure suisse. */

const MINUTE = 60_000;
/** Jour sans changement d'heure, pour compter tant que la date du vol n'est pas connue. */
const ANY_DAY = "2001-01-10";

/** Marges proposées entre l'arrivée à l'aéroport et le décollage, en minutes. */
export const margins = [90, 120, 180] as const;

export type Start = { id: string; /** Tel qu'il se lit dans « Partez de … » et dans la demande */ name: string; /** Dans la liste */ label: string; route?: Destination };

const station = (id: string, name?: string): Start => {
  const route = destinations.find((d) => d.id === id)!;
  return { id, name: name ?? route.name, label: name ? `${name} (${route.name})` : route.name, route };
};
/** Lieux de départ dont lib/routes.ts donne la durée depuis Granges. À Zermatt, les voitures s'arrêtent à Täsch. */
export const starts: Start[] = [
  { id: "granges", name: origin.name, label: origin.name },
  station("crans-montana"), station("verbier"), station("saas-fee"), station("zermatt", "Täsch"),
];

/**
 * La route d'une station à l'aéroport : on redescend jusqu'au dernier point commun des deux routes
 * depuis Granges (Martigny pour Verbier et Genève, Viège pour Zermatt et Milan), puis on continue.
 * Rien d'autre que les durées de lib/routes.ts, arrondies aux 5 minutes supérieures. La réservation,
 * l'agenda et les e-mails comptent avec elle aussi (lib/booking/time.ts).
 */
export function roadFrom(start: Pick<Start, "route">, to: Destination): Destination {
  const up = start.route;
  if (!up) return to;
  const fork = up.profile.findLast((p) => to.profile.some((q) => q.km === p.km && q.alt === p.alt))!;
  const minutes = up.minutes - minutesAt(up, fork.km) + to.minutes - minutesAt(to, fork.km);
  const down: RoutePoint[] = up.profile.filter((p) => p.km >= fork.km).reverse().map((p) => ({ ...p, km: up.km - p.km }));
  const on = to.profile.filter((p) => p.km > fork.km).map((p) => ({ ...p, km: up.km - 2 * fork.km + p.km }));
  return { ...to, km: up.km + to.km - 2 * fork.km, minutes: Math.ceil(Math.round(minutes) / 5) * 5, profile: [...down, ...on] };
}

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

/** « mardi 5 janvier », d'un seul tenant */
const day = (date: LocalDate, lang: Lang) => formatDate(date, lang).replace(/ \d{4}$/, "").replaceAll(" ", "\u00A0");

/** « 6 h 30 », et « minuit » plutôt que « 0 h ». */
export const clock = (time: LocalTime, lang: Lang = "fr") => (time === "00:00" ? pick(lang)("minuit", "midnight") : formatTime(time, lang));

/** Le jour du départ, sans confusion possible : la veille se dit, et une heure de la nuit se rattache à ses deux jours. */
export function dayOfDeparture({ departure }: Pickup, dated: boolean, lang: Lang = "fr"): string {
  const t = pick(lang);
  const on = day(departure.date, lang);
  if (departure.eve) return dated ? t(`la veille, ${on}`, `the day before, ${on}`) : t("la veille du vol", "the day before the flight");
  if (departure.time >= "04:00") return dated ? t(`le ${on}`, `on ${on}`) : t("le jour du vol", "on the day of the flight");
  if (!dated) return t("dans la nuit qui précède le vol", "during the night before the flight");
  const before = day(addDays(departure.date, -1), lang);
  // « du lundi 4 au mardi 5 janvier » : le mois n'est dit qu'une fois.
  const month = on.slice(on.lastIndexOf("\u00A0"));
  const eve = before.endsWith(month) ? before.slice(0, -month.length) : before;
  return t(`dans la nuit du ${eve} au\u00A0${on}`, `in the night between ${eve} and\u00A0${on}`);
}
