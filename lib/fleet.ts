export type VehicleId = "classe-s" | "classe-v" | "sprinter" | "pmr";

export type Vehicle = {
  id: VehicleId;
  name: string;
  tagline: string;
  description: string;
  /** Nombre maximal de passagers accepté en ligne. */
  maxPassengers: number;
  /** Texte de capacité affiché ; seulement ce que l’entreprise annonce. */
  capacity: string;
};

/**
 * Capacités annoncées par l’entreprise : Classe V jusqu’à 7 passagers,
 * Sprinter jusqu’à 16. La Classe S n’a pas de capacité publiée : 3 passagers
 * correspond à la banquette arrière d’une berline.
 */
export const fleet: Vehicle[] = [
  {
    id: "classe-s",
    name: "Mercedes Classe S",
    tagline: "La berline, pour voyager à deux ou à trois",
    description:
      "Sièges en cuir clair matelassé et écrans à l’arrière. Pour un rendez-vous d’affaires, un mariage ou un transfert à l’aéroport.",
    maxPassengers: 3,
    capacity: "Jusqu’à 3\u00A0passagers",
  },
  {
    id: "classe-v",
    name: "Mercedes Classe V",
    tagline: "Le van, pour une famille ou une équipe",
    description:
      "Des sièges individuels en cuir et un plafond étoilé.",
    maxPassengers: 7,
    capacity: "Jusqu’à 7\u00A0passagers",
  },
  {
    id: "sprinter",
    name: "Mercedes Sprinter",
    tagline: "Le minibus, pour partir tous ensemble",
    description:
      "Jusqu’à 16\u00A0passagers, sur des sièges en cuir matelassé.",
    maxPassengers: 16,
    capacity: "Jusqu’à 16\u00A0passagers",
  },
  {
    id: "pmr",
    name: "Sprinter adapté",
    tagline: "Pour monter à bord sans quitter son fauteuil",
    description:
      "Une plateforme homologuée pour fauteuil roulant à l’arrière et une porte latérale avec marchepied.",
    maxPassengers: 7,
    capacity: "Accès en fauteuil roulant",
  },
];

export const vehicleById = (id: VehicleId) => fleet.find((v) => v.id === id)!;
/** « Classe S », « Sprinter » : le nom sans la marque, d'un seul tenant. */
export const shortName = (id: VehicleId) => vehicleById(id).name.replace("Mercedes ", "").replace("Classe ", "Classe\u00A0");
