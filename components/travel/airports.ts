import type { Lang } from "@/lib/i18n";
import { destinationsIn, placeIn, type Destination } from "@/lib/routes";

export type Airport = Destination & { short: string };

/** Aéroports de lib/routes.ts, du plus proche au plus lointain, avec leur nom court. */
const near = [
  { id: "sion-aeroport", short: "Sion" },
  { id: "geneve-aeroport", short: "Genève" },
  { id: "milan-malpensa", short: "Milan Malpensa" },
  { id: "zurich-aeroport", short: "Zurich" },
];
export const airportsIn = (lang: Lang): Airport[] =>
  near.map(({ id, short }) => ({ ...destinationsIn(lang).find((d) => d.id === id)!, short: placeIn(lang, short) }));
