import type { Lang } from "./i18n";

/**
 * Toutes les photos viennent du site actuel de Black Alps Transport.
 * Là où une plaque se lit, l'adresse est /photos/<nom>.jpg : la même photo, avec la plaque Black Alps (lib/plates.ts).
 * `hd` : photo reprise en plus haute définition, plaque comprise, dans public/photos-hd.
 * `focus` : point d’intérêt (object-position), en pourcentage x y.
 */
const CDN = "https://le-de.cdn-website.com/bbe340c823bd412893b9ddb4b3391806/dms3rep/multi/opt/";

type Entry = { file: string; w: number; h: number; alt: string; focus: string; dev: string; hd?: true };

const e = (dev: number, file: string, w: number, h: number, focus: string, alt: string): Entry => ({
  file, w, h, alt, focus, dev: `/_dev/${dev}.jpg`,
});
const hd = (entry: Entry, w: number, h: number): Entry => ({ ...entry, w, h, hd: true });

const entries = {
  // Quatre saisons
  "v-printemps": e(33, "IMG_2229-5582c340-1920w.jpeg", 1920, 2560, "45% 62%", "Mercedes Classe V noire au bord d’une vigne, sous un arbre en fleurs, sommets enneigés derrière"),
  "sprinter-foret": e(57, "IMG_3649-1920w.jpeg", 1920, 2195, "48% 68%", "Mercedes Sprinter noir de face sur une route de montagne bordée de sapins"),
  "v-automne": hd(e(4, "105EA6DE-F8BE-40BF-981D-FB498B7487CA-1920w.png", 1086, 1448, "50% 53%", "Mercedes Classe V sur une petite route au milieu d’une forêt d’automne orange"), 2560, 3413),
  "v-hiver": e(39, "IMG_2058-06fd9861-1920w.jpeg", 1920, 2560, "46% 62%", "Mercedes Classe V noire sur une route enneigée entre des sapins blancs"),

  // Classe S
  "s-lac": e(40, "IMG_3347-1920w.jpeg", 1920, 1440, "48% 55%", "Mercedes Classe S noire sur une route de vigne, lac et montagnes en fond"),
  "s-interieur-arriere": e(42, "IMG_5602-1920w.jpeg", 1290, 2283, "50% 55%", "Places arrière de la Classe S en cuir clair matelassé, avec écrans"),
  "s-face": e(3, "451ADA0D-D03C-40B4-A39D-7B223BFB2523-1920w.png", 1052, 1448, "50% 45%", "Capot et calandre d’une Mercedes Classe S noire vus de haut"),
  "s-route": e(46, "IMG_5605-1920w.jpeg", 1290, 2106, "50% 55%", "Mercedes Classe S vue de l’arrière, face à une montagne du Valais"),
  "s-volant": e(47, "IMG_5603-1920w.jpeg", 1290, 2266, "50% 50%", "Poste de conduite de la Classe S, volant et sellerie en cuir clair"),
  "s-console": e(6, "IMG_5606-1920w.jpeg", 1290, 2263, "50% 55%", "Console centrale et siège passager de la Classe S"),
  "s-porte-ouverte": e(45, "IMG_5607-1920w.jpeg", 1290, 1536, "50% 50%", "Mercedes Classe S noire, porte arrière ouverte, montagnes en fond"),
  "s-aviation": e(55, "IMG_1628-2433d797-1920w.jpeg", 1920, 2560, "45% 62%", "Mercedes Classe S devant un terminal d’aviation privée"),
  "s-hotel": e(41, "Black+Alps+Transport+S%C3%A0rl-002-1920w.jpg", 640, 640, "45% 55%", "Mercedes Classe S devant l’entrée d’un hôtel décorée de guirlandes"),

  // Classe V
  "v-automne-face": hd(e(22, "A54AA3A9-C8B7-41C8-A805-4D561E63A9A9-1920w.png", 1086, 1448, "50% 62%", "Face avant d’une Mercedes Classe V, phares allumés, dans une forêt d’automne"), 1920, 2560),
  "v-automne-profil": e(23, "5D18447C-AB8A-4C40-B01A-E7B435E4D24E-1920w.png", 1086, 1448, "50% 55%", "Arrière d’une Mercedes Classe V noire parmi les feuilles d’automne"),
  "v-ciel-etoile": e(24, "43D3E553-ED4D-4E38-B435-0B5E0DC141F2-1920w.png", 1086, 1448, "50% 45%", "Sièges en cuir noir de la Classe V sous un plafond étoilé"),
  "v-ciel-bleu": e(26, "IMG_1920-1920w.jpeg", 1290, 1287, "55% 50%", "Porte latérale ouverte de la Classe V, plafond étoilé bleu"),
  "v-interieur-clair": e(21, "IMG_0376-1920w.jpeg", 1920, 2560, "50% 55%", "Salon arrière d’une Classe V avec sièges en cuir clair face à face"),
  "v-siege-vigne": e(32, "IMG_2237-1920w.jpeg", 1920, 2560, "50% 45%", "Siège passager en cuir noir, vigne en fleurs par la fenêtre"),
  "v-fleurs": e(17, "IMG_2228-1920w.jpeg", 1920, 2560, "55% 60%", "Mercedes Classe V devant un arbre en fleurs et une vigne"),
  "v-aeroport-sion": e(25, "IMG_2211-1920w.jpeg", 1920, 2560, "50% 58%", "Mercedes Classe V devant l’aéroport de Sion"),
  "v-montagnes": e(28, "IMG_9902-1920w.jpeg", 1920, 2560, "50% 60%", "Mercedes Classe V sur un chemin, vallée du Rhône en fond"),
  "v-jardin": e(19, "IMG_5973-1920w.jpeg", 1920, 2560, "50% 50%", "Mercedes Classe V noire de profil dans la cour d’un jardin"),

  // Sprinter
  "sprinter-interieur": e(56, "IMG_9673+%281%29-1920w.jpeg", 1920, 2560, "55% 55%", "Intérieur du Sprinter, sièges en cuir noir matelassé à surpiqûres"),
  "sprinter-prairie": e(54, "IMG_3647-1920w.jpeg", 1920, 1440, "48% 60%", "Mercedes Sprinter noir sur une route de montagne en été"),
  "sprinter-montagnes": e(29, "IMG_2858-5a46f9e1-1920w.jpeg", 1920, 2560, "55% 58%", "Mercedes Sprinter noir au-dessus de la vallée du Rhône"),
  "sprinter-aeroport-sion": e(34, "IMG_1735-1920w.jpeg", 1920, 2560, "55% 55%", "Mercedes Sprinter noir devant l’aéroport de Sion"),
  "sprinter-hiver": e(27, "IMG_2169-529549ac-1920w.jpeg", 1920, 1440, "50% 65%", "Mercedes Sprinter noir de profil dans un paysage enneigé"),
  "sprinter-soir": e(53, "IMG_1877-1920w.jpeg", 1920, 2560, "50% 60%", "Mercedes Sprinter noir devant une entrée éclairée"),

  // Transport adapté
  "pmr-rampe": e(7, "IMG_0513-1920w.jpeg", 1920, 2560, "50% 55%", "Sprinter adapté, portes arrière ouvertes et plateforme pour fauteuil roulant abaissée"),
  "pmr-lateral": e(35, "IMG_0517-1920w.jpeg", 1920, 2560, "50% 55%", "Porte latérale du Sprinter adapté, fauteuil roulant à bord et marchepied au sol"),
  "pmr-exterieur": e(37, "IMG_0516-1920w.jpeg", 1920, 2560, "50% 55%", "Sprinter adapté gris foncé, montagnes en fond"),

  // Histoire
  "emi": e(18, "IMG_5818-1920w.png", 1152, 1536, "50% 55%", "Une femme en tailleur sombre devant une Mercedes Classe V, sur une route bordée d’arbres d’automne"),
} satisfies Record<string, Entry>;

export type PhotoName = keyof typeof entries;

/** Photos où une plaque se lit : le coin haut gauche de la nouvelle, en pixels de la photo d'origine (lib/plates/<nom>.png). */
export const plates = {
  "v-printemps": [617, 1798],
  "v-hiver": [519, 1798],
  "s-lac": [1243, 934],
  "s-route": [561, 1113],
  "s-porte-ouverte": [137, 723],
  "s-aviation": [1443, 1683],
  "v-fleurs": [348, 1841],
  "v-aeroport-sion": [1379, 1629],
  "v-montagnes": [1233, 1846],
  "sprinter-prairie": [981, 951],
  "sprinter-aeroport-sion": [1456, 1831],
  "sprinter-soir": [213, 1827],
  "pmr-exterieur": [1474, 1624],
  "sprinter-foret": [900, 1603],
  "emi": [611, 912],
  "sprinter-montagnes": [1774, 1833],
} satisfies Partial<Record<PhotoName, [x: number, y: number]>>;

export type PlatedName = keyof typeof plates;

/** La photo telle qu'elle est chez l'ancien hébergeur. */
export const originalSrc = (name: PhotoName) => CDN + (entries[name] as Entry).file;

/** Les mêmes textes alternatifs, en anglais. */
const englishAlts: Record<PhotoName, string> = {
  "v-printemps": "Black Mercedes V-Class beside a vineyard, under a tree in blossom, snowy peaks behind",
  "sprinter-foret": "Black Mercedes Sprinter seen from the front on a mountain road lined with fir trees",
  "v-automne": "Mercedes V-Class on a small road through an orange autumn forest",
  "v-hiver": "Black Mercedes V-Class on a snowy road between white fir trees",
  "s-lac": "Black Mercedes S-Class on a vineyard road, lake and mountains behind",
  "s-interieur-arriere": "Rear seats of the S-Class in quilted light leather, with screens",
  "s-face": "Bonnet and grille of a black Mercedes S-Class seen from above",
  "s-route": "Mercedes S-Class seen from behind, facing a mountain in Valais",
  "s-volant": "Driving seat of the S-Class, steering wheel and light leather upholstery",
  "s-console": "Centre console and passenger seat of the S-Class",
  "s-porte-ouverte": "Black Mercedes S-Class with a rear door open, mountains behind",
  "s-aviation": "Mercedes S-Class in front of a private aviation terminal",
  "s-hotel": "Mercedes S-Class at a hotel entrance decorated with garlands",
  "v-automne-face": "Front of a Mercedes V-Class with its headlights on, in an autumn forest",
  "v-automne-profil": "Rear of a black Mercedes V-Class among autumn leaves",
  "v-ciel-etoile": "Black leather seats of the V-Class under a starlight ceiling",
  "v-ciel-bleu": "Open side door of the V-Class, blue starlight ceiling",
  "v-interieur-clair": "Rear cabin of a V-Class with light leather seats facing each other",
  "v-siege-vigne": "Black leather passenger seat, a vineyard in blossom through the window",
  "v-fleurs": "Mercedes V-Class in front of a tree in blossom and a vineyard",
  "v-aeroport-sion": "Mercedes V-Class outside Sion Airport",
  "v-montagnes": "Mercedes V-Class on a track, the Rhone Valley behind",
  "v-jardin": "Side view of a black Mercedes V-Class in a garden courtyard",
  "sprinter-interieur": "Inside the Sprinter, quilted black leather seats with contrast stitching",
  "sprinter-prairie": "Black Mercedes Sprinter on a mountain road in summer",
  "sprinter-montagnes": "Black Mercedes Sprinter above the Rhone Valley",
  "sprinter-aeroport-sion": "Black Mercedes Sprinter outside Sion Airport",
  "sprinter-hiver": "Side view of a black Mercedes Sprinter in a snowy landscape",
  "sprinter-soir": "Black Mercedes Sprinter in front of a lit entrance",
  "pmr-rampe": "Adapted Sprinter with its rear doors open and the wheelchair lift lowered",
  "pmr-lateral": "Side door of the adapted Sprinter, a wheelchair on board and the step on the ground",
  "pmr-exterieur": "Dark grey adapted Sprinter, mountains behind",
  "emi": "A woman in a dark suit in front of a Mercedes V-Class, on a road lined with autumn trees",
};

const local = process.env.NEXT_PUBLIC_LOCAL_MEDIA === "1";

export function photo(name: PhotoName, lang: Lang = "fr") {
  const { w, h, alt, focus, dev, hd } = entries[name] as Entry;
  const src = hd ? `/photos-hd/${name}.jpg` : local ? dev : name in plates ? `/photos/${name}.jpg` : originalSrc(name);
  return { src, width: w, height: h, alt: lang === "en" ? englishAlts[name] : alt, focus };
}
