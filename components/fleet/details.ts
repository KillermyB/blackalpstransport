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
export const newClasseS = "Nouveau modèle\u00A02026. À\u00A0notre connaissance, la première en\u00A0Valais.";
