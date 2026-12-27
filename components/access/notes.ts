import { pick, type Lang } from "@/lib/i18n";
import { whatsappHref } from "@/lib/site";

/** Ce que le chauffeur doit savoir avant de venir. Fonctions pures : rien n'est enregistré. */

export const chairs = { manuel: "Manuel", electrique: "Électrique", sans: "Sans fauteuil" } as const;
export const companions = {
  une: "Oui, une personne", plusieurs: "Oui, plusieurs", non: "Non", attendu: "Non, mais quelqu’un attend à l’arrivée",
} as const;
export const accesses = {
  marches: "Des marches", ascenseur: "Un ascenseur", pente: "Un chemin en pente", devant: "On peut s’arrêter devant la porte",
} as const;

const englishChoices = {
  chairs: { manuel: "Manual", electrique: "Electric", sans: "No wheelchair" },
  companions: { une: "Yes, one person", plusieurs: "Yes, several", non: "No", attendu: "No, but someone is waiting on arrival" },
  accesses: { marches: "Steps", ascenseur: "A lift", pente: "A sloping path", devant: "You can stop at the door" },
};
/** Les réponses proposées, dans la langue de la page. */
export const choicesIn = (lang: Lang) => pick(lang)<typeof englishChoices>({ chairs, companions, accesses }, englishChoices);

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
const known = <K extends string>(table: Record<K, string>, value: unknown): K | "" =>
  typeof value === "string" && Object.hasOwn(table, value) ? (value as K) : "";

/** Lit le formulaire ; un groupe de champs désactivé n'y figure pas. */
export function readAnswers(data: FormData): Answers {
  return {
    fauteuil: known(chairs, data.get("fauteuil")),
    largeur: clean(data.get("largeur")),
    poids: clean(data.get("poids")),
    accompagnant: known(companions, data.get("accompagnant")),
    acces: data.getAll("acces").flatMap((v) => known(accesses, v) || []),
  };
}

/** « 65 », « 65cm » et « 65,5 cm » se lisent pareil ; le reste est transmis tel qu'il est écrit. `comma` : la virgule des décimales. */
function measure(value: string, unit: RegExp, write: (n: string) => string, name: string, comma = ","): string {
  const v = clean(value);
  if (!v) return "";
  const m = /^(\d{2,3})(?:[.,](\d))?\s*([a-zè]*)\.?$/i.exec(v);
  if (!m || (m[3] && !unit.test(m[3]))) return `${name} ${v}`;
  return write(`${m[1]}${m[2] && m[2] !== "0" ? `${comma}${m[2]}` : ""}`);
}
const CM = /^(cm|centim[eè]t(?:re|er)s?)$/i;
/** Une largeur que n'a aucun fauteuil : des millimètres, ou une faute de frappe. On demande de relire, sans rien bloquer. */
export function widthDoubt(value: string, lang: Lang = "fr"): string {
  const m = /^(\d+)(?:[.,]\d+)?\s*([a-zè]*)\.?$/i.exec(clean(value));
  if (!m || (m[2] && !CM.test(m[2]))) return "";
  const cm = Number(m[1]);
  if (cm >= 40 && cm <= 120) return "";
  return pick(lang)(
    `${m[1]}\u00A0cm semble ${cm < 40 ? "peu" : "beaucoup"}. Relisez la mesure.`,
    `${m[1]}\u00A0cm seems ${cm < 40 ? "narrow" : "wide"}. Please check.`,
  );
}
export const chairWidth = (value: string, lang: Lang = "fr") => {
  const t = pick(lang);
  return widthDoubt(value)
    ? t(`largeur ${clean(value)} (à vérifier)`, `width ${clean(value)} (to be checked)`)
    : measure(value, CM, (n) => t(`${n}\u00A0cm de large`, `${n}\u00A0cm wide`), t("largeur", "width"), t(",", "."));
};
export const chairWeight = (value: string, lang: Lang = "fr") =>
  measure(value, /^(kgs?|kilos?|kilogram(?:me)?s?)$/i, (n) => `${n}\u00A0kg`, pick(lang)("poids", "weight"), pick(lang)(",", "."));

const words = {
  fauteuil: { manuel: "manuel", electrique: "électrique", sans: "aucun" },
  accompagnant: { une: "une personne", plusieurs: "plusieurs personnes", non: "aucun", attendu: "aucun, quelqu’un attend à l’arrivée" },
  acces: { marches: "des marches", ascenseur: "un ascenseur", pente: "un chemin en pente", devant: "arrêt possible devant la porte" },
};
const englishWords: typeof words = {
  fauteuil: { manuel: "manual", electrique: "electric", sans: "none" },
  accompagnant: { une: "one person", plusieurs: "several people", non: "none", attendu: "none, someone is waiting on arrival" },
  acces: { marches: "steps", ascenseur: "a lift", pente: "a sloping path", devant: "you can stop at the door" },
};

export type NoteLine = { label: string; value: string };

/** Les notes, dans l'ordre des questions. `value` vide : pas encore répondu. */
export function noteLines(a: Answers, lang: Lang = "fr"): NoteLine[] {
  const t = pick(lang);
  const say = t(words, englishWords);
  const onFoot = a.fauteuil === "sans";
  const size = onFoot ? [] : [chairWidth(a.largeur, lang), a.fauteuil === "electrique" ? chairWeight(a.poids, lang) : ""];
  const join = (...parts: string[]) => parts.filter(Boolean).join(", ");
  return [
    { label: t("Fauteuil", "Wheelchair"), value: join(a.fauteuil && say.fauteuil[a.fauteuil], ...size) },
    { label: t("Accompagnant", "Companion"), value: a.accompagnant && say.accompagnant[a.accompagnant] },
    { label: t("Accès", "Access"), value: join(...a.acces.map((k) => say.acces[k])) },
  ];
}

/** Ce qui reste à écrire dans WhatsApp, une ligne chacun. */
const tripIn = (lang: Lang) => pick(lang)(["Départ", "Arrivée", "Date et heure"], ["Pick-up", "Destination", "Date and time"]);

/** Sans réponse, le message porte aussi les questions, à compléter dans WhatsApp. */
export function notesMessage(a: Answers = noAnswers, lang: Lang = "fr"): string {
  const t = pick(lang);
  const colon = t("\u00A0: ", ": ");
  const trip = tripIn(lang);
  const lines = noteLines(a, lang).filter((l) => l.value);
  const body = lines.length
    ? [...lines.map((l) => `${l.label}${colon}${l.value}`), ...trip.map((q) => `${q}${colon}`)]
    : [
        ...t(
          ["Fauteuil (manuel ou électrique, largeur, poids)", "Accompagnant (oui ou non)", "Accès (étage, marches, ascenseur)"],
          ["Wheelchair (manual or electric, width, weight)", "Companion (yes or no)", "Access (floor, steps, lift)"],
        ),
        ...trip,
      ].map((q) => `${q}${colon}`);
  return `${t("Bonjour, je souhaite réserver un transport adapté.", "Hello, I would like to book accessible transport.")}\n\n${body.join("\n")}`;
}

export const notesHref = (a?: Answers, lang?: Lang) => whatsappHref(notesMessage(a, lang));
