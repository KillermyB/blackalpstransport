import { whatsappHref } from "@/lib/site";

/** Ce que le chauffeur doit savoir avant de venir. Fonctions pures : rien n'est enregistré. */

export const chairs = { manuel: "Manuel", electrique: "Électrique", sans: "Sans fauteuil" } as const;
export const companions = {
  une: "Oui, une personne", plusieurs: "Oui, plusieurs", non: "Non", attendu: "Non, mais quelqu’un attend à l’arrivée",
} as const;
export const accesses = {
  marches: "Des marches", ascenseur: "Un ascenseur", pente: "Un chemin en pente", devant: "On peut s’arrêter devant la porte",
} as const;

export type Answers = {
  fauteuil: keyof typeof chairs | "";
  largeur: string;
  /** Demandé pour un fauteuil électrique seulement : il est lourd, le chauffeur doit le savoir avant. */
  poids: string;
  accompagnant: keyof typeof companions | "";
  acces: (keyof typeof accesses)[];
};

export const noAnswers: Answers = { fauteuil: "", largeur: "", poids: "", accompagnant: "", acces: [] };

export const clean = (s: unknown) => (typeof s === "string" ? s.replace(/\s+/g, " ").trim() : "");
const pick = <K extends string>(table: Record<K, string>, value: unknown): K | "" =>
  typeof value === "string" && Object.hasOwn(table, value) ? (value as K) : "";

/** Lit le formulaire ; un groupe de champs désactivé n'y figure pas. */
export function readAnswers(data: FormData): Answers {
  return {
    fauteuil: pick(chairs, data.get("fauteuil")),
    largeur: clean(data.get("largeur")),
    poids: clean(data.get("poids")),
    accompagnant: pick(companions, data.get("accompagnant")),
    acces: data.getAll("acces").flatMap((v) => pick(accesses, v) || []),
  };
}

/** « 65 », « 65cm » et « 65,5 cm » se lisent pareil ; le reste est transmis tel qu'il est écrit. */
function measure(value: string, unit: RegExp, write: (n: string) => string, name: string): string {
  const v = clean(value);
  if (!v) return "";
  const m = /^(\d{2,3})(?:[.,](\d))?\s*([a-zè]*)\.?$/i.exec(v);
  if (!m || (m[3] && !unit.test(m[3]))) return `${name} ${v}`;
  return write(`${m[1]}${m[2] && m[2] !== "0" ? `,${m[2]}` : ""}`);
}
const CM = /^(cm|centim[eè]tres?)$/i;
/** Une largeur que n'a aucun fauteuil : des millimètres, ou une faute de frappe. On demande de relire, sans rien bloquer. */
export function widthDoubt(value: string): string {
  const m = /^(\d+)(?:[.,]\d+)?\s*([a-zè]*)\.?$/i.exec(clean(value));
  if (!m || (m[2] && !CM.test(m[2]))) return "";
  const cm = Number(m[1]);
  if (cm >= 40 && cm <= 120) return "";
  return `${m[1]}\u00A0cm semble ${cm < 40 ? "peu" : "beaucoup"}. Relisez la mesure.`;
}
export const chairWidth = (value: string) =>
  widthDoubt(value) ? `largeur ${clean(value)} (à vérifier)` : measure(value, CM, (n) => `${n}\u00A0cm de large`, "largeur");
export const chairWeight = (value: string) => measure(value, /^(kgs?|kilos?|kilogrammes?)$/i, (n) => `${n}\u00A0kg`, "poids");

const words = {
  fauteuil: { manuel: "manuel", electrique: "électrique", sans: "aucun" },
  accompagnant: { une: "une personne", plusieurs: "plusieurs personnes", non: "aucun", attendu: "aucun, quelqu’un attend à l’arrivée" },
  acces: { marches: "des marches", ascenseur: "un ascenseur", pente: "un chemin en pente", devant: "arrêt possible devant la porte" },
} as const;

export type NoteLine = { label: string; value: string };

/** Les notes, dans l'ordre des questions. `value` vide : pas encore répondu. */
export function noteLines(a: Answers): NoteLine[] {
  const onFoot = a.fauteuil === "sans";
  const size = onFoot ? [] : [chairWidth(a.largeur), a.fauteuil === "electrique" ? chairWeight(a.poids) : ""];
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ");
  return [
    { label: "Fauteuil", value: join(a.fauteuil && words.fauteuil[a.fauteuil], ...size) },
    { label: "Accompagnant", value: a.accompagnant && words.accompagnant[a.accompagnant] },
    { label: "Accès", value: join(...a.acces.map((k) => words.acces[k])) },
  ];
}

/** Ce qui reste à écrire dans WhatsApp, une ligne chacun. */
const trip = ["Départ", "Arrivée", "Date et heure"];

/** Sans réponse, le message porte aussi les questions, à compléter dans WhatsApp. */
export function notesMessage(a: Answers = noAnswers): string {
  const lines = noteLines(a).filter((l) => l.value);
  const body = lines.length
    ? [...lines.map((l) => `${l.label}\u00A0: ${l.value}`), ...trip.map((q) => `${q}\u00A0: `)]
    : ["Fauteuil (manuel ou électrique, largeur, poids)", "Accompagnant (oui ou non)", "Accès (étage, marches, ascenseur)", ...trip].map((q) => `${q}\u00A0: `);
  return `Bonjour, je souhaite réserver un transport adapté.\n\n${body.join("\n")}`;
}

export const notesHref = (a?: Answers) => whatsappHref(notesMessage(a));
