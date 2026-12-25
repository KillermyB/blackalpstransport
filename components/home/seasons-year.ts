import { logoPaths } from "@/components/ui/logo";

/** L'ordre de l'année. Une position est un nombre continu : 0 au printemps, 3 en hiver, 4 au printemps suivant. */
export const order = ["printemps", "ete", "automne", "hiver"] as const;
export type SeasonId = (typeof order)[number];

/** Saison au sens de la météo : l'hiver commence le 1er décembre. Mois lu à l'heure suisse. */
export function seasonAt(date: Date): SeasonId {
  const month = Number(new Intl.DateTimeFormat("en", { month: "numeric", timeZone: "Europe/Zurich" }).format(date));
  return order[Math.floor(((month + 9) % 12) / 3)];
}

/** Rang de la saison (0 à 3) pour n'importe quelle position, même négative. */
export const wrap = (n: number) => ((n % 4) + 4) % 4;

/** Position de la saison `i` la plus proche de `from`. À égale distance, le temps avance. */
export function nearest(from: number, i: number) {
  const gap = wrap(i - from);
  return Math.round(from + (gap > 2 ? gap - 4 : gap));
}

/** Hauteur de la crête, en pourcentage du cadre. */
export const RIDGE = 24;
const [first, ...rest] = logoPaths.small.ridge.slice(1).split("L").map((p) => p.split(" ").map(Number) as [number, number]);
const width = rest[rest.length - 1][0];
/** La crête du logo, ramenée à un carré de 100 sur 100. */
export const ridge = [first, ...rest].map(([x, y]) => [(x / width) * 100, (y / 128) * 100] as const);

/**
 * Le printemps et l'été montent de la vallée, l'automne et l'hiver descendent des sommets.
 * `f` va de 0 (la saison n'est pas là) à 1 (elle remplit le cadre).
 */
export function front(id: SeasonId, f: number) {
  const climbs = id === "printemps" || id === "ete";
  const top = climbs ? 100 - f * (100 + RIDGE) : f * (100 + RIDGE) - RIDGE;
  const line = ridge.map(([x, y]) => `${x.toFixed(2)}% ${(top + (y * RIDGE) / 100).toFixed(2)}%`).join(",");
  const side = climbs ? 100 : 0;
  return { top, clip: `polygon(${line},100% ${side}%,0% ${side}%)` };
}
