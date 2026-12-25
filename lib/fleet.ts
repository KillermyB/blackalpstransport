import type { PhotoName } from "./media";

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
  photos: PhotoName[];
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
      "Sellerie claire matelassée, écrans à l’arrière, silence de marche. Pour un rendez-vous d’affaires, un mariage ou un vol à prendre.",
    maxPassengers: 3,
    capacity: "Jusqu’à 3 passagers",
    photos: ["s-lac", "s-interieur-arriere", "s-face", "s-route", "s-volant"],
  },
  {
    id: "classe-v",
    name: "Mercedes Classe V",
    tagline: "Le van, pour la famille et l’équipe",
    description:
      "Des sièges en cuir individuels, un ciel étoilé au plafond et de la place pour les bagages ou les skis.",
    maxPassengers: 7,
    capacity: "Jusqu’à 7 passagers",
    photos: ["v-automne-face", "v-ciel-etoile", "v-interieur-clair", "v-hiver", "v-ciel-bleu"],
  },
  {
    id: "sprinter",
    name: "Mercedes Sprinter",
    tagline: "Le minibus, pour partir tous ensemble",
    description:
      "Seize places dans le même véhicule : personne ne cherche la route, personne ne conduit au retour.",
    maxPassengers: 16,
    capacity: "Jusqu’à 16 passagers",
    photos: ["sprinter-coteaux", "sprinter-interieur", "sprinter-prairie", "sprinter-foret", "sprinter-montagnes"],
  },
  {
    id: "pmr",
    name: "Sprinter adapté",
    tagline: "La plateforme, pour monter sans quitter son fauteuil",
    description:
      "Une plateforme homologuée pour fauteuil roulant à l’arrière et une porte latérale avec marchepied.",
    maxPassengers: 7,
    capacity: "Accès fauteuil roulant",
    photos: ["pmr-rampe", "pmr-lateral", "pmr-exterieur"],
  },
];

export const vehicleById = (id: VehicleId) => fleet.find((v) => v.id === id)!;
