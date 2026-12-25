import { addDays, isRealDate, weekday, type LocalDate } from "@/components/booking/dates";
import { knownRoute } from "@/components/booking/places";
import { altitudeAt, formatAlt, highest, SAMPLES } from "@/components/routes/geometry";
import { bookingConfig } from "@/lib/booking/config";
import { origin, type Destination, type RoutePoint } from "@/lib/routes";

/** « de » ou « pour » accordé au lieu écrit : de Granges, de la gare de Sion, d’Ayent, de l’aéroport. */
export function link(word: "de" | "pour", place: string): string {
  const p = place.trim().toLowerCase();
  if (/^(gare|rue|route|place|clinique|patinoire)\b/.test(p)) return `${word} la `;
  if (/^(a[eé]roport|a[eé]rodrome|h[oô]tel|h[oô]pital|avenue|all[eé]e)\b/.test(p)) return `${word} l’`;
  if (/^(chemin|domaine|chalet|ch[aâ]teau|caf[eé]|restaurant)\b/.test(p)) return word === "de" ? "du " : "pour le ";
  if (word === "de" && /^[aeiouyàâéèêëîïôöûü]/.test(p)) return "d’";
  return `${word} `;
}

const people = ["en solo", "à deux", "à trois", "à quatre", "à cinq", "à six", "à sept", "à huit", "à neuf", "à dix", "à onze", "à douze", "à treize", "à quatorze", "à quinze", "à seize"];
export const peopleOptions = people.map((text, i) => ({ value: i + 1, text }));

const long = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
/** "samedi 2 janvier", ou `null` si la réservation en ligne n'accepte pas cette date. */
export function dayText(date: LocalDate, today: LocalDate): string | null {
  if (!isRealDate(date) || date < today || date >= addDays(today, bookingConfig.maxDaysAhead)) return null;
  return long.format(Date.parse(`${date}T00:00:00Z`)).replace(/ 1 /, " 1er ");
}
/** Le premier samedi qui laisse au moins deux jours. */
export function nextSaturday(today: LocalDate): LocalDate {
  const from = addDays(today, 2);
  return addDays(from, (12 - weekday(from)) % 7);
}

/** Longueur d'un texte en cadratins, dans l'Archivo la plus large (mesures arrondies, par familles de lettres). */
export const ems = (text: string) =>
  [...text].reduce((sum, c) => sum + (/[ijl.,'’]/.test(c) ? 0.24 : /[frt -]/.test(c) ? 0.35 : /[mwCDGMNOQUW]/.test(c) ? 0.97 : /[A-Z]/.test(c) ? 0.82 : 0.67), 0);

/**
 * Largeur d'Archivo (62 à 125 %) pour qu'un texte tienne dans `room` cadratins.
 * Un nom long se resserre au lieu de casser la phrase ou d'en changer la taille.
 */
export function stretch(text: string, room: number): string {
  const ratio = room / Math.max(0.1, ems(text));
  return `${Math.round(Math.min(125, Math.max(62, 62 + (63 * (ratio - 0.51)) / 0.49)))}%`;
}

export type Trip = { route: Destination; reversed: boolean };
/** Route connue entre deux lieux, et son sens. */
export function tripOf(depart: string, arrivee: string): Trip | null {
  const route = knownRoute(depart, arrivee);
  if (!route) return null;
  return { route, reversed: knownRoute(origin.name, arrivee)?.id !== route.id };
}

/** La crête du logo, pour un trajet dont le relief n'est pas connu. */
const ridge: RoutePoint[] = [
  [0, 176], [45, 159], [70, 160], [105, 137], [155, 107], [192, 115], [280, 73], [318, 101], [372, 131], [420, 156], [486, 195],
  [546, 158], [560, 164], [652, 90], [693, 75], [723, 94], [843, 20], [876, 27], [902, 5], [920, 23], [1060, 142], [1150, 206], [1200, 211],
].map(([km, y]) => ({ km, alt: 430 + (211 - y) * 6.4 }));

/** Altitudes régulièrement espacées, dans le sens du trajet. */
export function altitudes(trip: Trip | null): number[] {
  const points = trip?.route.profile ?? ridge;
  const length = points[points.length - 1].km;
  const list = Array.from({ length: SAMPLES }, (_, i) => altitudeAt(points, (i / (SAMPLES - 1)) * length));
  return trip?.reversed ? list.reverse() : list;
}

/** Altitudes montrées, du bas au haut de la montagne : la même échelle pour toutes les routes. */
export const FLOOR = 250;
export const CEILING = 2050;

export type MountainLabel = { text: string; x: number; alt: number; side: "start" | "middle" | "end"; peak: boolean };

/**
 * Le point le plus haut au-dessus de la crête, les autres villes en dessous, dans le noir.
 * Une ville qui en toucherait une autre est omise (calcul pour un écran de 1024 px, le plus serré).
 */
export function mountainLabels(trip: Trip): MountainLabel[] {
  const { profile, km } = trip.route;
  const top = highest(trip.route);
  const alts = altitudes(trip);
  const last = alts.length - 1;
  const margin = 0.045;
  const taken: [number, number][] = [];
  const out: MountainLabel[] = [];
  const ends = [profile[0], profile[profile.length - 1]];
  for (const p of [top, ...ends, ...profile]) {
    if (!p.label || out.some((l) => l.text.startsWith(`${p.label},`))) continue;
    const x = trip.reversed ? 1 - p.km / km : p.km / km;
    const text = `${p.label}, ${formatAlt(p.alt)}`;
    const width = (text.length * 8) / 1024;
    const side = x < margin + width / 2 ? "start" : x > 1 - margin - width / 2 ? "end" : "middle";
    const left = side === "start" ? margin : side === "end" ? 1 - margin - width : x - width / 2;
    if (p === top) {
      out.push({ text, x, alt: p.alt, side, peak: true });
      continue;
    }
    // Dans le creux de la vallée, la place est prise par les chiffres du trajet et le bouton.
    if (p.alt < (left < 0.42 || left + width > 0.74 ? 470 : 370)) continue;
    if (taken.some(([l, r]) => left < r + 0.02 && left + width > l - 0.02)) continue;
    taken.push([left, left + width]);
    // Sur une pente, le nom descend jusqu'à être entièrement dans la montagne.
    const alt = Math.min(...alts.slice(Math.floor(left * last), Math.ceil((left + width) * last) + 1));
    out.push({ text, x, alt, side, peak: false });
  }
  return out;
}
