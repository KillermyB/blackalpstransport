import type { VehicleId } from "@/lib/fleet";

/** Apostrophes typographiques pour les textes de lib/fleet.ts. */
export const typo = (s: string) => s.replace(/'/g, "’").replace(/ ([:;?!])/g, "\u00A0$1");

/** « Mercedes Classe S » devient « la Classe S » dans les boutons. */
export const withArticle: Record<VehicleId, string> = {
  "classe-s": "la Classe\u00A0S",
  "classe-v": "la Classe\u00A0V",
  sprinter: "le Sprinter",
  pmr: "le Sprinter adapté",
};

export const bookingHref = (id: VehicleId) => `/reservation?vehicule=${id}`;

/** Annoncé par l’entreprise sur son compte Instagram en 2026. */
export const newClasseS = {
  model: "Nouveau modèle\u00A02026",
  claim: "À notre connaissance, la première en\u00A0Valais.",
};

/** Compléments propres à la page Flotte, sans chiffre qui ne soit pas publié. */
export const details: Record<VehicleId, { passengers: string; idealFor: string }> = {
  "classe-s": { passengers: "Jusqu’à 3", idealFor: "Un rendez-vous, un mariage, un transfert à l’aéroport" },
  "classe-v": { passengers: "Jusqu’à 7", idealFor: "La famille, une petite équipe, une journée de\u00A0ski" },
  sprinter: { passengers: "Jusqu’à 16", idealFor: "Un groupe, un séminaire, les invités d’une fête" },
  pmr: { passengers: "Jusqu’à 7, selon les fauteuils à\u00A0bord", idealFor: "Une personne en fauteuil roulant et ses proches" },
};

/** Ce que chaque véhicule a de propre, tiré des textes et des photos de l’entreprise. Rien n’est dit de ce qu’on ignore. */
export const compared: Record<VehicleId, string[]> = {
  "classe-s": ["Cuir clair matelassé", "Écrans à l’arrière", "Modèle\u00A02026"],
  "classe-v": ["Sièges individuels en cuir", "Plafond étoilé", "De la place pour les bagages ou les skis"],
  sprinter: ["Sièges en cuir matelassé", "Tout le groupe dans le même véhicule"],
  pmr: ["Plateforme homologuée pour fauteuil roulant", "Porte latérale avec marchepied", "Places selon les fauteuils à\u00A0bord"],
};
