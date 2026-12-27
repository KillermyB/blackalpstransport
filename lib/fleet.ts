import { pick, type Lang } from "./i18n";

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

/** Les textes anglais des mêmes véhicules. */
const english: Record<VehicleId, Pick<Vehicle, "name" | "tagline" | "description" | "capacity">> = {
  "classe-s": {
    name: "Mercedes S-Class",
    tagline: "The saloon, for two or three passengers",
    description: "Quilted light leather seats and screens in the back. For a business meeting, a wedding or an airport transfer.",
    capacity: "Up to 3\u00A0passengers",
  },
  "classe-v": {
    name: "Mercedes V-Class",
    tagline: "The van, for a family or a team",
    description: "Individual leather seats and a starlight ceiling.",
    capacity: "Up to 7\u00A0passengers",
  },
  sprinter: {
    name: "Mercedes Sprinter",
    tagline: "The minibus, for travelling all together",
    description: "Up to 16\u00A0passengers, on quilted leather seats.",
    capacity: "Up to 16\u00A0passengers",
  },
  pmr: {
    name: "Adapted Sprinter",
    tagline: "Get on board without leaving your wheelchair",
    description: "A certified wheelchair lift at the back and a side door with a step.",
    capacity: "Wheelchair access",
  },
};
const englishFleet = fleet.map((v) => ({ ...v, ...english[v.id] }));

export const fleetIn = (lang: Lang) => pick(lang)(fleet, englishFleet);
export const vehicleById = (id: VehicleId, lang: Lang = "fr") => fleetIn(lang).find((v) => v.id === id)!;
/** « Classe S », « Sprinter » : le nom sans la marque, d'un seul tenant. */
export const shortName = (id: VehicleId, lang: Lang = "fr") => vehicleById(id, lang).name.replace("Mercedes ", "").replace("Classe ", "Classe\u00A0");
