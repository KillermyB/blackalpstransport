import { destinations, origin } from "@/lib/routes";

/**
 * Prix de départ d'un aller simple, en francs entiers, TVA comprise. Seulement des tarifs donnés par l'entreprise.
 * Un trajet absent de la liste n'affiche aucun prix ; liste vide, le site n'en montre nulle part.
 *
 * `from` et `to` : « granges » ou un `id` de lib/routes.ts. Le prix vaut dans les deux sens. Exemple :
 * { from: "granges", to: "geneve-aeroport", chf: … }, { from: "verbier", to: "geneve-aeroport", chf: … }
 */
export type Price = { from: string; to: string; chf: number };
export const prices: Price[] = [];

/** Ce que couvre le prix, dit une fois sous le titre de la page Voyage. */
export const priceNote = "Prix de départ par véhicule, pour un aller simple.";

/** Le départ de lib/routes.ts et de lib/pickup.ts, sous le nom employé ici. */
export const home = origin.name.toLowerCase();

export const placeIds = [home, ...destinations.map((d) => d.id)];

/** « Dès 1’250 CHF », d'un seul tenant. */
export const formatPrice = (chf: number) => `Dès\u00A0${String(chf).replace(/\B(?=(\d{3})+$)/g, "’")}\u00A0CHF`;

/** Le prix à afficher pour ce trajet, dans un sens ou dans l'autre ; `undefined` si l'entreprise n'en a pas donné. */
export function priceOf(from: string, to: string, list: Price[] = prices): string | undefined {
  const found = list.find((p) => (p.from === from && p.to === to) || (p.from === to && p.to === from));
  return found && formatPrice(found.chf);
}
