import { pick, type Lang } from "@/lib/i18n";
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
export const priceNote = (lang: Lang) => pick(lang)("Prix de départ par véhicule, pour un aller simple.", "Starting price per vehicle, one way.");

/** Le départ de lib/routes.ts et de lib/pickup.ts, sous le nom employé ici. */
export const home = origin.name.toLowerCase();

export const placeIds = [home, ...destinations.map((d) => d.id)];

/** « Dès 1’250 CHF », « From CHF 1,250 », d'un seul tenant. */
export function formatPrice(chf: number, lang: Lang = "fr") {
  const amount = String(chf).replace(/\B(?=(\d{3})+$)/g, pick(lang)("’", ","));
  return pick(lang)(`Dès\u00A0${amount}\u00A0CHF`, `From\u00A0CHF\u00A0${amount}`);
}

/** Le prix à afficher pour ce trajet, dans un sens ou dans l'autre ; `undefined` si l'entreprise n'en a pas donné. */
export function priceOf(from: string, to: string, lang: Lang, list: Price[] = prices): string | undefined {
  const found = list.find((p) => (p.from === from && p.to === to) || (p.from === to && p.to === from));
  return found && formatPrice(found.chf, lang);
}
