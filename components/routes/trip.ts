import { pick, type Lang } from "@/lib/i18n";
import { origin, type Destination, type RoutePoint } from "@/lib/routes";
import { altitudeAt } from "./geometry";

/**
 * Allure prévue sur chaque tronçon du profil, en km/h, dans l'ordre des points de lib/routes.ts :
 * environ 105 sur l'autoroute, 65 à 75 sur la route de plaine, 35 à 55 en montagne et en ville.
 * Seules les proportions comptent : le total est toujours ramené à la durée annoncée du trajet.
 */
export const PACE: Record<string, number[]> = {
  zermatt: [70, 65, 50, 50, 50, 50],
  verbier: [105, 105, 65, 60, 35],
  "geneve-aeroport": [105, 105, 105, 105, 105, 105, 105, 100, 85],
  "crans-montana": [50, 40, 40, 40],
  "sion-aeroport": [60, 60, 65, 55],
  "saas-fee": [70, 65, 50, 50, 50, 35],
  "milan-malpensa": [70, 65, 75, 60, 55, 55, 70, 90, 105],
  "zurich-aeroport": [105, 105, 105, 105, 105, 105, 105, 105, 100, 90],
  lausanne: [105, 105, 105, 105, 105, 60],
  berne: [105, 105, 105, 105, 105, 105, 105, 100],
};

/** Minutes de route depuis Granges à chaque point du profil, avant et après mise à l'échelle. */
export function rawMinutes(d: Destination): number[] {
  let total = 0;
  return d.profile.map((p, i) => {
    if (i) total += ((p.km - d.profile[i - 1].km) / (PACE[d.id]?.[i - 1] ?? 60)) * 60;
    return total;
  });
}
function marks(d: Destination): number[] {
  const raw = rawMinutes(d);
  const scale = d.minutes / raw[raw.length - 1];
  return raw.map((m) => m * scale);
}

/** Lit `x` sur l'échelle `xs` et rend la valeur correspondante de `ys`. */
function read(xs: number[], ys: number[], x: number): number {
  const last = xs.length - 1;
  if (x <= xs[0]) return ys[0];
  if (x >= xs[last]) return ys[last];
  let i = 0;
  while (x > xs[i + 1]) i++;
  return ys[i] + ((x - xs[i]) / (xs[i + 1] - xs[i])) * (ys[i + 1] - ys[i]);
}
export const minutesAt = (d: Destination, km: number) => read(d.profile.map((p) => p.km), marks(d), km);
export const kmAt = (d: Destination, minutes: number) => read(marks(d), d.profile.map((p) => p.km), minutes);

/** Le trajet depuis Granges, déjà rempli dans la réservation. */
export const tripHref = (d: Destination) => `/reservation?depart=${encodeURIComponent(origin.name)}&arrivee=${encodeURIComponent(d.name)}`;

/** Lieux nommés du trajet, départ et arrivée compris. */
export const stops = (d: Destination) => d.profile.filter((p) => p.label);

/** Un lieu nommé est « atteint » à moins de 1,2 % du trajet. */
export function stopNear(d: Destination, km: number, reach = 0.012): RoutePoint | undefined {
  return stops(d).filter((p) => Math.abs(p.km - km) <= d.km * reach).sort((a, b) => Math.abs(a.km - km) - Math.abs(b.km - km))[0];
}

/** Formes à employer après « entre » et « et », quand le nom du profil ne suffit pas. */
const inSentence: Record<string, string> = {
  "Col du Simplon": "le col du Simplon",
  "Hauts de Lausanne": "les hauts de Lausanne",
  "Châtel-St-Denis": "Châtel-Saint-Denis",
  "Genève Aéroport": "l’aéroport de Genève",
  "Sion Aéroport": "l’aéroport de Sion",
  "Zurich Aéroport": "l’aéroport de Zurich",
  "Milan Malpensa": "Malpensa",
  "Simplon Pass": "the Simplon Pass",
  "Above Lausanne": "the hills above Lausanne",
};
const named = (p: RoutePoint) => inSentence[p.label!] ?? p.label!;

export type Passage = { km: number; alt: number; minutes: number; place: string; stop?: RoutePoint };

/**
 * Où l'on en est après `km` kilomètres. Les valeurs sont arrondies à ce que l'on sait vraiment :
 * altitude exacte dans un lieu nommé et à 10 m près ailleurs, temps à 5 min près au-delà d'une demi-heure de trajet.
 */
export function passage(d: Destination, km: number, lang: Lang = "fr"): Passage {
  const stop = stopNear(d, km);
  const at = stop?.km ?? km;
  const grain = d.minutes > 30 ? 5 : 1;
  const minutes = at >= d.km ? d.minutes : Math.min(d.minutes, Math.round(minutesAt(d, at) / grain) * grain);
  if (stop) return { km: Math.round(at), alt: stop.alt, minutes, place: stop.label!, stop };
  const before = stops(d).findLast((p) => p.km < km)!;
  const after = stops(d).find((p) => p.km > km)!;
  return { km: Math.round(km), alt: Math.round(altitudeAt(d.profile, km) / 10) * 10, minutes, place: pick(lang)(`Entre ${named(before)} et ${named(after)}`, `Between ${named(before)} and ${named(after)}`) };
}

/** Écart avec l'altitude du départ, en toutes lettres. */
export function compareWithStart(d: Destination, alt: number, lang: Lang = "fr"): string {
  const gap = Math.round(alt - d.profile[0].alt);
  const t = pick(lang);
  if (gap === 0) return t("À l’altitude de Granges", "At the same altitude as Granges");
  return t(`${Math.abs(gap)}\u00A0m plus ${gap > 0 ? "haut" : "bas"} que Granges`, `${Math.abs(gap)}\u00A0m ${gap > 0 ? "above" : "below"} Granges`);
}
