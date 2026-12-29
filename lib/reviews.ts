import { pick, type Lang } from "@/lib/i18n";

/**
 * Les avis affichés sur l'accueil (le premier) et sur la page Avis (tous), le plus récent en tête.
 * Seulement de vrais avis, reçus par le formulaire ou publiés sur Google, recopiés mot pour mot et avec leur note,
 * même basse : ne montrer que les bons tromperait le lecteur.
 *
 * { note: 5, texte: "…", langue: "fr", prenom: "Camille", trajet: ["Genève Aéroport", "Geneva Airport"] }
 */
export type Review = {
  note: 1 | 2 | 3 | 4 | 5;
  /** Dans la langue du client, jamais traduit */
  texte: string;
  /** Une phrase du même avis, mot pour mot : l'accueil n'affiche qu'elle sur téléphone */
  extrait?: string;
  langue: Lang;
  prenom: string;
  trajet?: [fr: string, en: string];
  /** Lu sur la fiche Google : la page le dit à la place du trajet */
  google?: true;
};
export const reviews: Review[] = [
  // Fiche Google, publié fin novembre ou début décembre 2026, lu le 29.12.2026.
  { note: 5, texte: "Un grand merci pour le transport rapide et confortable Valais - Genève.\nSympathique et professionnel\u00A0!", extrait: "Sympathique et professionnel\u00A0!", langue: "fr", prenom: "Arthur", google: true },
];

/** La fiche Google de l'entreprise, lue le 29.12.2026. À remettre à jour de temps en temps. */
export const googleListing = {
  note: 5,
  count: 10,
  href: "https://search.google.com/local/reviews?placeid=ChIJJUtyMkhZYYkRuP2zoEDkqBA",
};

/** « 5,0 sur Google, 10 avis » */
export const googleScore = (lang: Lang) => {
  const note = googleListing.note.toFixed(1);
  return pick(lang)(`${note.replace(".", ",")} sur Google, ${googleListing.count} avis`, `${note} on Google, ${googleListing.count} reviews`);
};

/**
 * « +300 clients satisfaits » sur l'accueil. Chiffre de la maquette, pas encore confirmé par l'entreprise : à remplacer
 * par le sien, qu'elle peut justifier, avant le passage sur blackalpstransport.com (docs/BASCULE-DU-DOMAINE.md).
 */
export const happyClients = 300;

export type ShownReview = Omit<Review, "trajet" | "google"> & { detail?: string };

export const reviewsIn = (lang: Lang, list: Review[] = reviews): ShownReview[] =>
  list.map(({ trajet, google, ...r }) => {
    const detail = google ? pick(lang)("avis Google", "Google review") : trajet && pick(lang)(...trajet);
    return { ...r, ...(detail && { detail }) };
  });
