import { pick, type Lang } from "@/lib/i18n";
import { destinations, origin } from "@/lib/routes";

/**
 * Prix de départ d'un aller simple, en francs entiers, TVA comprise. Seulement des tarifs donnés par l'entreprise.
 * `null` : tarif attendu, le site écrit « Dès xxx CHF ». C'est la maquette : aucun `null` ne doit rester
 * le jour du passage sur blackalpstransport.com (docs/BASCULE-DU-DOMAINE.md).
 * Un trajet absent de la liste n'affiche aucun prix ; liste vide, le site n'en montre nulle part.
 *
 * `from` et `to` : « granges » ou un `id` de lib/routes.ts. Le prix vaut dans les deux sens. Un trajet qui
 * ne passe pas par Granges peut s'ajouter : { from: "verbier", to: "geneve-aeroport", chf: null }
 */
export type Price = { from: string; to: string; chf: number | null };
export const prices: Price[] = [
  { from: "granges", to: "sion-aeroport", chf: null },
  { from: "granges", to: "geneve-aeroport", chf: null },
  { from: "granges", to: "milan-malpensa", chf: null },
  { from: "granges", to: "zurich-aeroport", chf: null },
  { from: "granges", to: "crans-montana", chf: null },
  { from: "granges", to: "verbier", chf: null },
  { from: "granges", to: "saas-fee", chf: null },
  { from: "granges", to: "zermatt", chf: null },
  { from: "granges", to: "lausanne", chf: null },
  { from: "granges", to: "berne", chf: null },
];

/** Ce que couvre le prix, dit une fois sous le titre de la page Voyage. */
export const priceNote = (lang: Lang) => pick(lang)("Prix de départ par véhicule, pour un aller simple.", "Starting price per vehicle, one way.");

/** Le départ de lib/routes.ts et de lib/pickup.ts, sous le nom employé ici. */
export const home = origin.name.toLowerCase();

export const placeIds = [home, ...destinations.map((d) => d.id)];

/** « Dès 1’250 CHF », « From CHF 1,250 », d'un seul tenant ; « xxx » tant que le tarif manque. */
export function formatPrice(chf: number | null, lang: Lang = "fr") {
  const amount = chf === null ? "xxx" : String(chf).replace(/\B(?=(\d{3})+$)/g, pick(lang)("’", ","));
  return pick(lang)(`Dès\u00A0${amount}\u00A0CHF`, `From\u00A0CHF\u00A0${amount}`);
}

/** Le prix à afficher pour ce trajet, dans un sens ou dans l'autre ; `undefined` si l'entreprise n'en a pas donné. */
export function priceOf(from: string, to: string, lang: Lang, list: Price[] = prices): string | undefined {
  const found = list.find((p) => (p.from === from && p.to === to) || (p.from === to && p.to === from));
  return found && formatPrice(found.chf, lang);
}
