import { roadFrom, starts } from "@/lib/pickup";
import { destinations, origin, type Destination } from "@/lib/routes";
import { normalize } from "./clean";
import { bookingConfig } from "./config";
import type { Booking } from "./types";

/** Aides pures (dates, durées, références) : aucun accès réseau ni secret ici. */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;

const parts = new Intl.DateTimeFormat("en-GB", {
  timeZone: bookingConfig.timeZone,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

/** Écart entre l'heure suisse et l'UTC à un instant donné, en millisecondes. */
function offsetAt(instant: number): number {
  const p = Object.fromEntries(parts.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
  return Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second) - Math.floor(instant / 1000) * 1000;
}

/**
 * Convertit une date et une heure suisses en instant UTC, ou null si la date
 * n'existe pas (31 février).
 * - Heure sautée au printemps (02:30 le jour du changement) : décalée d'une heure, 03:30.
 * - Heure répétée en automne : la première des deux, donc jamais en retard.
 */
export function zurichToUtc(date: string, time: string): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(`${date}T${time}`);
  if (!m) return null;
  const [year, month, day, hour, minute] = m.slice(1).map(Number);
  if (hour > 23 || minute > 59) return null;
  const local = Date.UTC(year, month - 1, day, hour, minute);
  const check = new Date(local);
  if (check.getUTCMonth() !== month - 1 || check.getUTCDate() !== day) return null;

  const before = offsetAt(local - 24 * HOUR);
  const after = offsetAt(local + 24 * HOUR);
  const valid = [local - before, local - after].filter((t) => offsetAt(t) === local - t);
  return new Date(valid.length ? Math.min(...valid) : local - before);
}

/** Bornes UTC d'un mois suisse « AAAA-MM », fin exclue ; null si le mois est invalide. */
export function monthRange(month: string): { start: Date; end: Date } | null {
  const m = /^(\d{4})-(0[1-9]|1[0-2])$/.exec(month);
  if (!m) return null;
  const year = Number(m[1]);
  const next = m[2] === "12" ? `${String(year + 1).padStart(4, "0")}-01` : `${m[1]}-${String(Number(m[2]) + 1).padStart(2, "0")}`;
  const start = zurichToUtc(`${month}-01`, "00:00");
  const end = zurichToUtc(`${next}-01`, "00:00");
  return start && end ? { start, end } : null;
}

/** Entouré d'espaces : un nom se cherche en mots entiers. */
const words = (s: string) => ` ${normalize(s)} `;

/**
 * Noms de rue, à retirer avant de chercher la ville : « rue de Lausanne 45 » à
 * Genève n'est pas à Lausanne. Avec un numéro, tout le nom part ; sans numéro,
 * le mot qui suit « rue de ».
 */
const STREET = " (?:rue|avenue|av|route|rte|chemin|ch|quai|place|boulevard|bd|passage|impasse)";
const streets = new RegExp(`(?:${STREET}(?: \\p{L}+)*? \\d+\\p{L}?|${STREET} (?:de la|de l|du|des|de|d) \\p{L}+| \\p{L}+ stra(?:ss|ß)e)(?= )`, "gu");
/** « Rue de Genève », seule : le nom de la rue est le seul indice, on le garde. */
const withoutStreets = (s: string) => {
  const rest = s.split(/[,;\n]/).map((part) => words(part).replace(streets, "")).join(" ");
  return /\p{L}/u.test(rest) ? ` ${normalize(rest)} ` : words(s);
};

/** Villes du point de départ habituel : les temps de route sont comptés depuis Granges. */
const homeTowns = ["granges", "sierre", "sion"];

type Place = { home: boolean; /** Granges même, d'où partent les kilomètres et les durées de lib/routes.ts */ origin?: boolean; destination?: Destination };

/**
 * Reconnaît une saisie libre. Une fois les noms de rue retirés, la ville se
 * trouve à la fin d'une adresse : le dernier nom reconnu l'emporte, puis le plus long.
 */
function locate(input: string): Place {
  const text = withoutStreets(input);
  let best = { end: -1, length: 0 };
  let place: Place = { home: false };
  const consider = (name: string, found: Place) => {
    const word = words(name);
    if (!word.trim()) return;
    const at = text.lastIndexOf(word);
    if (at < 0) return;
    const end = at + word.length;
    if (end === best.end && word.length === best.length) {
      place = { home: place.home || found.home, destination: place.destination ?? found.destination };
    } else if (end > best.end || (end === best.end && word.length > best.length)) {
      best = { end, length: word.length };
      place = found;
    }
  };
  for (const town of homeTowns) consider(town, { home: true, origin: town === normalize(origin.name) });
  for (const destination of destinations) {
    const home = homeTowns.some((town) => words(destination.name).includes(` ${town} `));
    for (const name of [destination.name, ...destination.aliases]) consider(name, { home, destination });
  }
  return place;
}

/** Destination du trajet, dans un sens ou dans l'autre, si l'autre bout est près de Granges. */
export function matchDestination(depart: string, arrivee: string): Destination | undefined {
  const from = locate(depart);
  const to = locate(arrivee);
  const found = [from.home ? to.destination : undefined, to.home ? from.destination : undefined].filter(
    (d): d is Destination => d !== undefined,
  );
  return found.sort((a, b) => b.minutes - a.minutes)[0];
}

/** Deux lieux de lib/routes.ts, différents. */
function ends(depart: string, arrivee: string): [Destination, Destination] | undefined {
  const [from, to] = [locate(depart).destination, locate(arrivee).destination];
  return from && to && from !== to ? [from, to] : undefined;
}

const isStation = (d: Destination) => starts.some((s) => s.route === d);

/**
 * Distance et durée à annoncer : la route depuis ou vers Granges, ou celle d'une station à la
 * plaine, comme sur /voyage-et-loisirs. Rien ailleurs, même à Sion ou à Sierre : les kilomètres
 * comptés depuis Granges y seraient faux.
 */
export function knownRoad(depart: string, arrivee: string): Pick<Destination, "km" | "minutes"> | undefined {
  const both = ends(depart, arrivee);
  if (both) return isStation(both[0]) !== isStation(both[1]) ? roadFrom({ route: both[0] }, both[1]) : undefined;
  const [from, to] = [locate(depart), locate(arrivee)];
  return from.origin ? to.destination : to.origin ? from.destination : undefined;
}

/** Durée connue d'un trajet, en minutes. Sion et Sierre comptent ici comme Granges : c'est assez juste pour l'agenda. */
export function knownMinutes(depart: string, arrivee: string): number | undefined {
  const both = ends(depart, arrivee);
  return both ? roadFrom({ route: both[0] }, both[1]).minutes : matchDestination(depart, arrivee)?.minutes;
}

/** Durée à bloquer dans l'agenda ; valeur par défaut quand la route est inconnue. */
export const tripMinutes = (depart: string, arrivee: string): number => knownMinutes(depart, arrivee) ?? bookingConfig.defaultMinutes;

/**
 * Trajet à vide, en minutes : la voiture part de Granges et y revient. Après
 * Granges → Genève elle est encore sur la route du retour ; avant Genève → Granges,
 * elle est déjà partie ; pour Verbier → Genève, les deux. Zéro quand la route est inconnue.
 */
export function emptyRun(depart: string, arrivee: string): { before: number; after: number } {
  const both = ends(depart, arrivee);
  if (both) return { before: both[0].minutes, after: both[1].minutes };
  const minutes = matchDestination(depart, arrivee)?.minutes ?? 0;
  return locate(depart).destination ? { before: minutes, after: 0 } : { before: 0, after: minutes };
}

export type Leg = { sens: "aller" | "retour"; start: Date; end: Date; depart: string; arrivee: string; before: number; after: number };

export type Plan =
  | { ok: true; legs: Leg[] }
  | { ok: false; code: "invalid" | "too_soon"; fields: Record<string, string> };

/** Calcule les plages à bloquer et vérifie délai, horizon et ordre aller puis retour. */
export function planTrip(
  b: Pick<Booking, "type" | "depart" | "arrivee" | "date" | "heure" | "retourDate" | "retourHeure" | "dureeHeures">,
  now: Date = new Date(),
): Plan {
  const invalid = (fields: Record<string, string>): Plan => ({ ok: false, code: "invalid", fields });
  const latest = now.getTime() + bookingConfig.maxDaysAhead * 24 * HOUR;
  const tooFar = "Cette date est trop lointaine pour une réservation en ligne. Appelez-nous.";

  const start = zurichToUtc(b.date, b.heure);
  if (!start) return invalid({ date: "Cette date n’existe pas." });
  if (start.getTime() < now.getTime() + bookingConfig.minNoticeHours * HOUR)
    return { ok: false, code: "too_soon", fields: { date: "Ce départ est trop proche pour une réservation en ligne." } };
  if (start.getTime() > latest) return invalid({ date: tooFar });

  const known = knownMinutes(b.depart, b.arrivee);
  const minutes = b.type === "mise-a-disposition" && b.dureeHeures ? b.dureeHeures * 60 : (known ?? bookingConfig.defaultMinutes);
  const outbound: Leg = {
    sens: "aller",
    start,
    end: new Date(start.getTime() + minutes * MINUTE),
    depart: b.depart,
    arrivee: b.arrivee,
    ...(b.type === "mise-a-disposition" ? { before: 0, after: 0 } : emptyRun(b.depart, b.arrivee)),
  };
  if (b.type !== "aller-retour") return { ok: true, legs: [outbound] };

  const back = b.retourDate && b.retourHeure ? zurichToUtc(b.retourDate, b.retourHeure) : null;
  if (!back) return invalid({ retourDate: "Cette date n’existe pas." });
  if (back <= start) return invalid({ retourDate: "Le retour doit avoir lieu après l’aller." });
  if (known && back < outbound.end)
    return invalid({ retourHeure: "À cette heure, l’aller ne sera pas encore terminé. Choisissez un retour plus tard." });
  if (back.getTime() > latest) return invalid({ retourDate: tooFar });
  // Durée inconnue : la valeur par défaut ne doit pas empiéter sur le retour demandé.
  if (outbound.end > back) outbound.end = back;

  return {
    ok: true,
    legs: [
      outbound,
      {
        sens: "retour",
        start: back,
        end: new Date(back.getTime() + minutes * MINUTE),
        depart: b.arrivee,
        arrivee: b.depart,
        ...emptyRun(b.arrivee, b.depart),
      },
    ],
  };
}

/** 18:00 en Suisse, la veille du jour suisse où tombe cet instant. */
export function eveningBefore(instant: Date): Date | null {
  const p = Object.fromEntries(parts.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
  const day = new Date(Date.UTC(p.year, p.month - 1, p.day - 1)).toISOString().slice(0, 10);
  return zurichToUtc(day, "18:00");
}

/** 10:00 en Suisse, le lendemain du jour suisse où tombe cet instant. */
export function morningAfter(instant: Date): Date | null {
  const p = Object.fromEntries(parts.formatToParts(instant).map((x) => [x.type, Number(x.value)]));
  const day = new Date(Date.UTC(p.year, p.month - 1, p.day + 1)).toISOString().slice(0, 10);
  return zurichToUtc(day, "10:00");
}

/** Sans 0/O, 1/I/L ni U : la référence se dicte au téléphone sans erreur. */
export const ALPHABET = "23456789ABCDEFGHJKMNPQRSTVWXYZ";

/** Référence du type BA-7K3QX, tirée au hasard. */
export function createReference(): string {
  let code = "";
  const limit = 256 - (256 % ALPHABET.length); // écarte le biais du modulo
  while (code.length < 5) {
    for (const byte of crypto.getRandomValues(new Uint8Array(16)))
      if (byte < limit && code.length < 5) code += ALPHABET[byte % ALPHABET.length];
  }
  return `BA-${code}`;
}
