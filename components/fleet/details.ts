import type { VehicleId } from "@/lib/fleet";

/** Apostrophes typographiques pour les textes de lib/fleet.ts. */
export const typo = (s: string) => s.replace(/'/g, "’").replace(/ ([:;?!])/g, "\u00A0$1");

/** « Mercedes Classe S » devient « la Classe S » dans les boutons. */
export const withArticle: Record<VehicleId, string> = {
  "classe-s": "la Classe S",
  "classe-v": "la Classe V",
  sprinter: "le Sprinter",
  pmr: "le Sprinter adapté",
};

export const bookingHref = (id: VehicleId) => `/reservation?vehicule=${id}`;

/** Compléments propres à la page Flotte, sans chiffre qui ne soit pas publié. */
export const details: Record<VehicleId, { passengers: string; idealFor: string }> = {
  "classe-s": { passengers: "Jusqu’à 3", idealFor: "Un rendez-vous, un mariage, un transfert à l’aéroport" },
  "classe-v": { passengers: "Jusqu’à 7", idealFor: "La famille, une petite équipe, une journée de ski" },
  sprinter: { passengers: "Jusqu’à 16", idealFor: "Un groupe, un séminaire, les invités d’une fête" },
  pmr: { passengers: "Jusqu’à 7, selon les fauteuils à bord", idealFor: "Une personne en fauteuil roulant et ses proches" },
};
