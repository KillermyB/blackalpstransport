import { matchDestination, tripMinutes } from "@/lib/booking/time";
import type { TripType } from "@/lib/booking/types";
import { destinations, origin } from "@/lib/routes";

export const normalize = (s: string) =>
  s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

const local = [
  "Granges", "Sion", "Sierre", "Crans-Montana", "Gare de Sion", "Gare de Sierre",
  "Martigny", "Montana", "Vercorin", "Zinal", "Grimentz", "Nendaz", "Loèche-les-Bains", "Brigue", "Montreux", "Lausanne",
];

/** Suggestions du formulaire ; la saisie libre reste toujours possible. */
export const placeSuggestions: string[] = [...local.slice(0, 5), ...destinations.map((d) => d.name), ...local.slice(5)]
  .filter((name, i, all) => all.findIndex((n) => normalize(n) === normalize(name)) === i);

export function suggest(query: string, exclude = ""): string[] {
  const q = normalize(query);
  const other = normalize(exclude);
  const pool = placeSuggestions.filter((p) => normalize(p) !== other);
  if (!q) return pool.slice(0, 6);
  const score = (p: string) => {
    const n = normalize(p);
    if (n.startsWith(q)) return 0;
    if (n.split(" ").some((w) => w.startsWith(q))) return 1;
    return n.includes(q) ? 2 : 3;
  };
  const byAlias = destinations.filter((d) => d.aliases.some((a) => normalize(a).startsWith(q))).map((d) => d.name);
  return pool
    .map((p) => ({ p, s: byAlias.includes(p) ? Math.min(1, score(p)) : score(p) }))
    .filter((x) => x.s < 3)
    .sort((a, b) => a.s - b.s)
    .slice(0, 6)
    .map((x) => x.p);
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

/** Minutes à réserver pour un trajet, dans un sens. */
export const blockedMinutes = (t: { type: TripType; depart: string; arrivee: string; dureeHeures: number }) =>
  t.type === "mise-a-disposition" ? t.dureeHeures * 60 : tripMinutes(t.depart, t.arrivee);
