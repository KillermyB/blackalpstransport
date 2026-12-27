import { pick, type Lang } from "@/lib/i18n";

/**
 * Destinations au départ de Granges VS. Valeurs indicatives, sans trafic.
 *
 * Distances et durées : arrondies à 5 km et 5 min, recoupées en décembre 2026 avec himmera.com,
 * planderoute.net et shuttledirect.com (trajets depuis Sion ou Sierre, corrigés jusqu'à Granges),
 * climbfinder.com (Granges – Crans par Lens, 13,9 km) et l'OFROU (Brigue – frontière de Gondo, 42,5 km).
 * Altitudes : search.ch/meteo (Granges, Susten, Flanthey, Lens, Täsch, Le Châble, Saas-Balen),
 * Wikipédia (villes, aéroports, A9 et A12), OFROU (Simplon 2005 m), valais.ch (Gondo), quaeldich.de (Saas-Fee).
 * Estimés, faute de source directe : le contournement de Lausanne (620 m ; Puidoux, sur le même tracé, est à 617 m)
 * et trois points de plaine sans étiquette (Crans-Montana km 1, Sion Aéroport km 4 et 11).
 * Les altitudes sont celles des localités ; l'autoroute peut passer un peu plus haut ou plus bas.
 * Zurich et Berne : par l'autoroute (Vevey, Fribourg), pas par le train-auto du Lötschberg.
 */
export type RoutePoint = {
  /** Kilomètres depuis Granges */
  km: number;
  /** Altitude en mètres */
  alt: number;
  /** Nom affiché sur le profil, pour les points remarquables */
  label?: string;
};
export type Destination = {
  id: string;
  name: string;
  /** Orthographes acceptées pour reconnaître une saisie libre (minuscules, sans accents) */
  aliases: string[];
  km: number;
  minutes: number;
  /** Une phrase utile au voyageur */
  note: string;
  /** Suite du voyage quand la route s'arrête avant la destination */
  onward?: string;
  profile: RoutePoint[];
};

export const origin = { name: "Granges", alt: 510 };

const granges: RoutePoint = { km: 0, alt: origin.alt, label: origin.name };

/** L'ordre est celui de l'affichage ; la première destination est montrée au chargement. */
export const destinations: Destination[] = [
  {
    id: "zermatt", name: "Zermatt", aliases: ["tasch", "taesch"], km: 65, minutes: 70,
    note: "La route s’arrête à Täsch pour les voitures. Une navette ferroviaire rejoint Zermatt en 12\u00A0minutes.",
    onward: "puis train",
    profile: [
      granges, { km: 17, alt: 633 }, { km: 36, alt: 658, label: "Viège" }, { km: 44, alt: 800, label: "Stalden" },
      { km: 52, alt: 1120, label: "Saint-Nicolas" }, { km: 61, alt: 1406 }, { km: 65, alt: 1442, label: "Täsch" },
    ],
  },
  {
    id: "verbier", name: "Verbier", aliases: ["verbier station"], km: 70, minutes: 60,
    note: "On quitte l’autoroute à Martigny, puis la route monte par Sembrancher et Le Châble.",
    profile: [
      granges, { km: 15, alt: 483, label: "Sion" }, { km: 42, alt: 471, label: "Martigny" }, { km: 55, alt: 717, label: "Sembrancher" },
      { km: 61, alt: 827, label: "Le Châble" }, { km: 70, alt: 1500, label: "Verbier" },
    ],
  },
  {
    id: "geneve-aeroport", name: "Genève Aéroport", aliases: ["geneve", "aeroport de geneve", "geneva", "gva", "cointrin"], km: 170, minutes: 110,
    note: "Prévoyez de la marge aux heures de pointe, surtout entre Lausanne et Genève.",
    profile: [
      granges, { km: 42, alt: 471, label: "Martigny" }, { km: 57, alt: 414 }, { km: 76, alt: 380, label: "Villeneuve" },
      { km: 87, alt: 500 }, { km: 94, alt: 617 }, { km: 111, alt: 620, label: "Hauts de Lausanne" }, { km: 123, alt: 374 },
      { km: 150, alt: 401, label: "Nyon" }, { km: 170, alt: 430, label: "Genève Aéroport" },
    ],
  },
  {
    id: "crans-montana", name: "Crans-Montana", aliases: ["crans", "montana"], km: 15, minutes: 25,
    note: "La route monte directement depuis Granges, par Flanthey et Lens.",
    profile: [
      granges, { km: 1, alt: 520 }, { km: 4, alt: 743, label: "Flanthey" }, { km: 9.5, alt: 1134, label: "Lens" }, { km: 15, alt: 1500, label: "Crans-Montana" },
    ],
  },
  {
    id: "sion-aeroport", name: "Sion Aéroport", aliases: ["aeroport de sion", "aeroport sion", "sion airport"], km: 15, minutes: 15,
    note: "L’aéroport le plus proche. La route reste en plaine tout du long.",
    profile: [
      granges, { km: 4, alt: 506 }, { km: 6, alt: 504, label: "Saint-Léonard" }, { km: 11, alt: 492 }, { km: 15, alt: 483, label: "Sion Aéroport" },
    ],
  },
  {
    id: "saas-fee", name: "Saas-Fee", aliases: ["saas fee", "saas"], km: 60, minutes: 65,
    note: "Le village est sans voitures\u00A0: l’arrivée se fait au parking de l’entrée.",
    profile: [
      granges, { km: 17, alt: 633 }, { km: 36, alt: 658, label: "Viège" }, { km: 43, alt: 800, label: "Stalden" },
      { km: 53, alt: 1484 }, { km: 56.5, alt: 1560, label: "Saas-Grund" }, { km: 60, alt: 1795, label: "Saas-Fee" },
    ],
  },
  {
    id: "milan-malpensa", name: "Milan Malpensa", aliases: ["malpensa", "mxp"], km: 195, minutes: 160,
    note: "Par le col du Simplon, ouvert toute l’année. De fortes chutes de neige peuvent le fermer temporairement.",
    profile: [
      granges, { km: 17, alt: 633 }, { km: 36, alt: 658 }, { km: 44, alt: 678, label: "Brigue" }, { km: 65, alt: 2005, label: "Col du Simplon" },
      { km: 74, alt: 1476 }, { km: 86, alt: 850, label: "Gondo" }, { km: 106, alt: 272, label: "Domodossola" },
      { km: 135, alt: 211 }, { km: 195, alt: 234, label: "Milan Malpensa" },
    ],
  },
  {
    id: "zurich-aeroport", name: "Zurich Aéroport", aliases: ["zurich", "aeroport de zurich", "zuerich", "zrh", "kloten"], km: 290, minutes: 180,
    note: "Par l’autoroute, via Fribourg et Berne. Prévoyez une pause en chemin.",
    profile: [
      granges, { km: 42, alt: 471, label: "Martigny" }, { km: 76, alt: 380 }, { km: 87, alt: 500 }, { km: 96, alt: 866, label: "Châtel-St-Denis" },
      { km: 111, alt: 770 }, { km: 133, alt: 610 }, { km: 165, alt: 540, label: "Berne" }, { km: 227, alt: 440 },
      { km: 270, alt: 381 }, { km: 290, alt: 432, label: "Zurich Aéroport" },
    ],
  },
  {
    id: "lausanne", name: "Lausanne", aliases: ["lausanne gare", "ouchy"], km: 105, minutes: 70,
    note: "L’autoroute passe au-dessus du lac. La fin du trajet dépend de votre adresse en ville.",
    profile: [
      granges, { km: 42, alt: 471, label: "Martigny" }, { km: 57, alt: 414 }, { km: 76, alt: 380, label: "Villeneuve" },
      { km: 87, alt: 500 }, { km: 94, alt: 617, label: "Puidoux" }, { km: 105, alt: 526, label: "Lausanne" },
    ],
  },
  {
    id: "berne", name: "Berne", aliases: ["bern"], km: 165, minutes: 100,
    note: "Par Vevey et Fribourg. Le point le plus haut se trouve à Châtel-Saint-Denis.",
    profile: [
      granges, { km: 42, alt: 471, label: "Martigny" }, { km: 57, alt: 414 }, { km: 76, alt: 380 }, { km: 87, alt: 500 },
      { km: 96, alt: 866, label: "Châtel-St-Denis" }, { km: 111, alt: 770, label: "Bulle" }, { km: 133, alt: 610, label: "Fribourg" },
      { km: 165, alt: 540, label: "Berne" },
    ],
  },
];

/** Les lieux qui portent un autre nom en anglais. */
const englishPlaces: Record<string, string> = {
  "Genève": "Geneva",
  "Genève Aéroport": "Geneva Airport",
  "Sion Aéroport": "Sion Airport",
  "Zurich Aéroport": "Zurich Airport",
  "Gare de Sion": "Sion station",
  "Gare de Sierre": "Sierre station",
  "Hauts de Lausanne": "Above Lausanne",
  "Loèche-les-Bains": "Leukerbad",
  "Col du Simplon": "Simplon Pass",
  "Saint-Nicolas": "St. Niklaus",
  "Viège": "Visp",
  "Brigue": "Brig",
  "Berne": "Bern",
};

/** Le nom d'un lieu dans la langue de la page. Un nom inconnu ne change pas. */
export const placeIn = (lang: Lang, name: string): string => (lang === "en" ? (englishPlaces[name] ?? name) : name);

const englishNotes: Record<string, { note: string; onward?: string }> = {
  "zermatt": { note: "Cars stop at Täsch. A shuttle train reaches Zermatt in 12\u00A0minutes.", onward: "then train" },
  "verbier": { note: "We leave the motorway at Martigny, then the road climbs through Sembrancher and Le Châble." },
  "geneve-aeroport": { note: "Allow extra time at rush hour, especially between Lausanne and Geneva." },
  "crans-montana": { note: "The road climbs straight up from Granges, through Flanthey and Lens." },
  "sion-aeroport": { note: "The closest airport. The road stays on the valley floor all the way." },
  "saas-fee": { note: "The village is car-free: we arrive at the car park by the entrance." },
  "milan-malpensa": { note: "Over the Simplon Pass, open all year. Heavy snow can close it for a while." },
  "zurich-aeroport": { note: "By motorway, through Fribourg and Bern. Allow for a break on the way." },
  "lausanne": { note: "The motorway runs above the lake. The last stretch depends on your address in town." },
  "berne": { note: "Through Vevey and Fribourg. The highest point is at Châtel-Saint-Denis." },
};
const english = destinations.map((d): Destination => ({
  ...d,
  ...englishNotes[d.id],
  name: placeIn("en", d.name),
  profile: d.profile.map((p) => (p.label ? { ...p, label: placeIn("en", p.label) } : p)),
}));

/** Les destinations, noms et phrases dans la langue de la page ; identifiants, distances et durées ne changent pas. */
export const destinationsIn = (lang: Lang): Destination[] => pick(lang)(destinations, english);
