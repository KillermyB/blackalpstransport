import { pick, type Lang } from "@/lib/i18n";

/**
 * Les avis affichés sur l'accueil (les trois premiers) et sur la page Avis (tous), le plus récent en tête.
 * Seulement de vrais avis, reçus par le formulaire, recopiés mot pour mot et avec leur note, même basse :
 * ne montrer que les bons tromperait le lecteur.
 *
 * { note: 5, texte: "…", langue: "fr", prenom: "Camille", trajet: ["Genève Aéroport", "Geneva Airport"] }
 */
export type Review = {
  note: 1 | 2 | 3 | 4 | 5;
  /** Dans la langue du client, jamais traduit */
  texte: string;
  langue: Lang;
  prenom: string;
  trajet?: [fr: string, en: string];
};
export const reviews: Review[] = [];

/** `note` absente : c'est un exemple, ses étoiles restent vides. */
export type ShownReview = { note?: Review["note"]; texte: string; langue: Lang; prenom: string; trajet?: string };

/**
 * La maquette, tant que la liste est vide : la place des avis, sans rien faire dire à personne.
 * Aucun exemple ne doit rester le jour du passage sur blackalpstransport.com (docs/BASCULE-DU-DOMAINE.md).
 */
const samples: { texte: [string, string]; trajet: [string, string] }[] = [
  { texte: ["Ici, les mots d’un client après son transfert à l’aéroport.", "Here, a client’s own words after an airport transfer."], trajet: ["Genève Aéroport", "Geneva Airport"] },
  { texte: ["Ici, l’avis d’une famille de retour de la montagne.", "Here, a family’s review after a trip to the mountains."], trajet: ["Zermatt", "Zermatt"] },
  { texte: ["Ici, celui d’une entreprise qui nous a confié ses invités.", "Here, one from a company that trusted us with its guests."], trajet: ["Journée d’affaires", "Business day"] },
];

export function reviewsIn(lang: Lang, list: Review[] = reviews): { sample: boolean; items: ShownReview[] } {
  const t = pick(lang);
  if (list.length) return { sample: false, items: list.map(({ trajet, ...r }) => ({ ...r, ...(trajet && { trajet: t(...trajet) }) })) };
  return { sample: true, items: samples.map((s) => ({ texte: t(...s.texte), langue: lang, prenom: t("Prénom", "First name"), trajet: t(...s.trajet) })) };
}
