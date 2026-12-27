import type { VehicleId } from "@/lib/fleet";
import { pick, type Lang } from "@/lib/i18n";

/** Apostrophes typographiques pour les textes de lib/fleet.ts. */
export const typo = (s: string) => s.replace(/'/g, "’").replace(/ ([:;?!])/g, "\u00A0$1");

/** « Mercedes Classe S » devient « la Classe S » dans les boutons. */
const french: Record<VehicleId, string> = {
  "classe-s": "la Classe\u00A0S",
  "classe-v": "la Classe\u00A0V",
  sprinter: "le Sprinter",
  pmr: "le Sprinter adapté",
};

const english: Record<VehicleId, string> = {
  "classe-s": "the S-Class",
  "classe-v": "the V-Class",
  sprinter: "the Sprinter",
  pmr: "the adapted Sprinter",
};
export const withArticle = (id: VehicleId, lang: Lang) => pick(lang)(french, english)[id];

/** Annoncé par l’entreprise sur son compte Instagram en 2026. */
export const newClasseS = (lang: Lang) =>
  pick(lang)("Modèle\u00A02026, à\u00A0notre connaissance la première en\u00A0Valais.", "2026\u00A0model, to our knowledge the first in\u00A0Valais.");
