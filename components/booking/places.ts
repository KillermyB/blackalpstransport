import { normalize } from "@/lib/booking/clean";
import { matchDestination, tripMinutes } from "@/lib/booking/time";
import type { TripType } from "@/lib/booking/types";
import type { Lang } from "@/lib/i18n";
import { destinations, destinationsIn, origin, placeIn } from "@/lib/routes";

const local = [
  "Granges", "Sion", "Sierre", "Crans-Montana", "Gare de Sion", "Gare de Sierre",
  "Martigny", "Montana", "Vercorin", "Zinal", "Grimentz", "Nendaz", "Loèche-les-Bains", "Brigue", "Montreux", "Lausanne",
];

/** Suggestions du formulaire ; la saisie libre reste toujours possible. */
export const placeSuggestions: string[] = [...local.slice(0, 5), ...destinations.map((d) => d.name), ...local.slice(5)]
  .filter((name, i, all) => all.findIndex((n) => normalize(n) === normalize(name)) === i);

/** Avant la première lettre : au départ, les environs de Granges ; à l'arrivée, les aéroports et les stations. */
const opening = {
  depart: placeSuggestions.slice(0, 7),
  arrivee: ["Genève Aéroport", "Sion Aéroport", "Zermatt", "Crans-Montana", "Verbier", "Sion"],
};

export function suggest(query: string, exclude = "", name: keyof typeof opening = "depart", lang: Lang = "fr"): string[] {
  const q = normalize(query);
  const other = normalize(exclude);
  const without = (list: string[]) => list.map((p) => placeIn(lang, p)).filter((p) => normalize(p) !== other);
  if (!q) return without(opening[name]).slice(0, name === "depart" ? 6 : 5);
  const pool = without(placeSuggestions);
  const score = (p: string) => {
    const n = normalize(p);
    if (n.startsWith(q)) return 0;
    if (n.split(" ").some((w) => w.startsWith(q))) return 1;
    return n.includes(q) ? 2 : 3;
  };
  const byAlias = destinationsIn(lang).filter((d) => d.aliases.some((a) => normalize(a).startsWith(q))).map((d) => d.name);
  return pool
    .map((p) => ({ p, s: byAlias.includes(p) ? Math.min(1, score(p)) : score(p) }))
    .filter((x) => x.s < 3)
    .sort((a, b) => a.s - b.s)
    .slice(0, 6)
    .map((x) => x.p);
}

/**
 * Le lieu que quelques lettres désignent sans hésitation (« zer » : Zermatt). Rien si le mot est
 * déjà complet (« Genève » n'est pas forcément l'aéroport) ou si deux lieux commencent ainsi.
 */
export function complete(query: string, options: string[]): string | undefined {
  const q = normalize(query);
  const found = options.filter((o) => normalize(o).startsWith(q));
  return q.length > 2 && found.length === 1 && /^\S/.test(normalize(found[0]).slice(q.length)) ? found[0] : undefined;
}

/** Aéroport ou gare : le numéro de vol ou de train devient utile. */
export const isTransportHub = (place: string) =>
  /\b(aeroport|airport|flughafen|aerodrome|gva|zrh|mxp|malpensa|cointrin|kloten|gare|bahnhof|station|terminal|vol)\b/.test(normalize(place));

/**
 * Route connue du trajet, avec la même règle que le serveur ; un départ encore
 * vide compte comme Granges.
 */
export const knownRoute = (depart: string, arrivee: string) =>
  matchDestination(depart.trim() || origin.name, arrivee.trim() || origin.name);

/** Un bout du trajet que la route n'atteint pas, d'où que l'on vienne : Zermatt s'arrête à Täsch. */
export const roadEnd = (d: { depart: string; arrivee: string }, lang: Lang = "fr") => {
  const end = [d.arrivee, d.depart].filter((p) => p.trim()).map((p) => knownRoute("", p)).find((r) => r?.onward);
  return end && destinationsIn(lang).find((r) => r.id === end.id);
};

/** Minutes à réserver pour un trajet, dans un sens. */
export const blockedMinutes = (t: { type: TripType; depart: string; arrivee: string; dureeHeures: number }) =>
  t.type === "mise-a-disposition" ? t.dureeHeures * 60 : tripMinutes(t.depart, t.arrivee);
