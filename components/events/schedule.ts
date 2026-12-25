export type Departure = { time: string; vehicle: string; who: string; from: string; to: string; note?: string };

/** Exemple de mariage avec trois véhicules. Aucun horaire réel. */
export const weddingDay: Departure[] = [
  { time: "13\u00A0h\u00A030", vehicle: "Sprinter", who: "Les invités", from: "Hôtel", to: "Église" },
  { time: "14\u00A0h\u00A015", vehicle: "Classe\u00A0S", who: "Les mariés", from: "Maison", to: "Église" },
  { time: "15\u00A0h\u00A045", vehicle: "Classe\u00A0V", who: "La famille et les témoins", from: "Église", to: "Photos" },
  { time: "17\u00A0h\u00A030", vehicle: "Sprinter", who: "Les invités", from: "Apéritif", to: "Salle" },
  { time: "23\u00A0h", vehicle: "Sprinter", who: "Premier retour, puis d’autres selon la soirée", from: "Salle", to: "Hôtel" },
];
