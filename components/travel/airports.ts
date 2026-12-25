import { destinations, type Destination } from "@/lib/routes";

export type Airport = Destination & { short: string };

/** Aéroports de lib/routes.ts, du plus proche au plus lointain, avec leur nom court. */
export const airports: Airport[] = [
  { id: "sion-aeroport", short: "Sion" },
  { id: "geneve-aeroport", short: "Genève" },
  { id: "milan-malpensa", short: "Milan Malpensa" },
  { id: "zurich-aeroport", short: "Zurich" },
].map(({ id, short }) => ({ ...destinations.find((d) => d.id === id)!, short }));
