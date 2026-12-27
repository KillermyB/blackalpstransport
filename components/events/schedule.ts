import { addDays, formatDate, formatTime, isRealDate } from "@/components/booking/dates";
import { pick, type Lang } from "@/lib/i18n";
import { fleet, shortName, vehicleById, type VehicleId } from "@/lib/fleet";
import { whatsappHref } from "@/lib/site";

/** L'horaire d'un événement, composé par le visiteur. Fonctions pures. */

/**
 * `time` se compte depuis minuit du jour choisi : « 24:30 » est 0 h 30 après la soirée, « 00:30 » avant
 * la journée. Le visiteur choisit l'une ou l'autre, rien n'est deviné.
 */
export type Departure = { id: string; time: string; vehicle: VehicleId; who: string; from: string; to: string };
export type OccasionId = "mariage" | "anniversaire" | "seminaire" | "concert";

const day = (occasion: OccasionId, rows: [string, VehicleId, string, string, string][]): Departure[] =>
  rows.map(([time, vehicle, who, from, to], i) => ({ id: `${occasion}-${i}`, time, vehicle, who, from, to }));

/** Exemples de départ, à adapter. Aucun horaire réel. */
export const occasions: { id: OccasionId; label: string; phrase: string; rows: Departure[] }[] = [
  {
    id: "mariage", label: "Mariage", phrase: "un mariage",
    rows: day("mariage", [
      ["13:30", "sprinter", "Les invités", "Hôtel", "Église"],
      ["14:15", "classe-s", "Les mariés", "Maison", "Église"],
      ["15:45", "classe-v", "La famille, les témoins", "Église", "Photos"],
      ["23:00", "sprinter", "Premier retour", "Salle", "Hôtel"],
    ]),
  },
  {
    id: "anniversaire", label: "Anniversaire", phrase: "un anniversaire",
    rows: day("anniversaire", [
      ["18:30", "sprinter", "Les invités", "Gare", "Restaurant"],
      ["22:30", "sprinter", "Premier retour", "Restaurant", "Gare"],
      ["24:30", "classe-v", "Dernier retour", "Restaurant", "Maison"],
    ]),
  },
  {
    id: "seminaire", label: "Séminaire", phrase: "un séminaire",
    rows: day("seminaire", [
      ["08:30", "sprinter", "Les participants", "Gare", "Salle"],
      ["12:00", "sprinter", "Tout le groupe", "Salle", "Restaurant"],
      ["13:45", "sprinter", "Tout le groupe", "Restaurant", "Salle"],
      ["17:30", "sprinter", "Les participants", "Salle", "Hôtel"],
    ]),
  },
  {
    id: "concert", label: "Concert", phrase: "un concert",
    rows: day("concert", [
      ["18:00", "classe-v", "Votre groupe", "Maison", "Concert"],
      ["23:30", "classe-v", "Votre groupe", "Concert", "Maison"],
    ]),
  },
];

/** Les mêmes exemples en anglais : horaires et véhicules identiques. */
const english: Record<OccasionId, { label: string; phrase: string; rows: [who: string, from: string, to: string][] }> = {
  mariage: {
    label: "Wedding", phrase: "a wedding",
    rows: [["The guests", "Hotel", "Church"], ["The couple", "Home", "Church"], ["Family and witnesses", "Church", "Photos"], ["First return", "Venue", "Hotel"]],
  },
  anniversaire: {
    label: "Birthday", phrase: "a birthday",
    rows: [["The guests", "Station", "Restaurant"], ["First return", "Restaurant", "Station"], ["Last return", "Restaurant", "Home"]],
  },
  seminaire: {
    label: "Conference", phrase: "a conference",
    rows: [["The participants", "Station", "Venue"], ["The whole group", "Venue", "Restaurant"], ["The whole group", "Restaurant", "Venue"], ["The participants", "Venue", "Hotel"]],
  },
  concert: {
    label: "Concert", phrase: "a concert",
    rows: [["Your group", "Home", "Concert"], ["Your group", "Concert", "Home"]],
  },
};
const englishOccasions = occasions.map((o) => ({
  ...o,
  ...english[o.id],
  rows: o.rows.map((r, i): Departure => {
    const [who, from, to] = english[o.id].rows[i];
    return { ...r, who, from, to };
  }),
}));
export const occasionsIn = (lang: Lang) => pick(lang)(occasions, englishOccasions);

export const weddingDay = occasions[0].rows;
export const occasionById = (id: OccasionId, lang: Lang = "fr") => occasionsIn(lang).find((o) => o.id === id)!;

export const MAX_ROWS = 20;
export const TEXT_MAX = 60;
/** Heures proposées : la journée, puis la nuit qui la suit jusqu'à 5 h. */
export const dayHours = Array.from({ length: 24 }, (_, h) => h);
export const nightHours = [24, 25, 26, 27, 28];
const LAST = 28 * 60 + 45;

const pad = (n: number) => String(n).padStart(2, "0");
const minutes = (time: string) => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));
const clock = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
/** L'heure telle qu'on la lit : « 24:30 » donne « 0 h 30 ». */
const readTime = (time: string, lang: Lang) => formatTime(clock(minutes(time) % (24 * 60)), lang);

export const sortRows = (rows: Departure[]) => [...rows].sort((a, b) => minutes(a.time) - minutes(b.time));

/** Le départ suivant repart d'où le dernier s'est arrêté, une heure plus tard. */
export function nextRow(rows: Departure[], id: string): Departure {
  const last = rows[rows.length - 1];
  return { ...last, id, time: clock(Math.min(minutes(last.time) + 60, LAST)), who: "", from: last.to, to: "" };
}

type Part = "avant" | "jour" | "après";
const partOf = (time: string): Part => (time < "05" ? "avant" : time < "24" ? "jour" : "après");
const capital = (s: string) => s[0].toUpperCase() + s.slice(1);
const weekday = (date: string, lang: Lang) => formatDate(date, lang).split(" ")[0];
const night = (evening: string, lang: Lang) => {
  const [eve, day] = [weekday(evening, lang), formatDate(addDays(evening, 1), lang)];
  return pick(lang)(`Nuit de ${eve} à ${day}`, `Night between ${eve} and ${day}`);
};

/** Le nom d'un moment, avec ses deux jours quand la date est connue : une nuit ne se confond pas avec l'autre. */
export function partLabel(part: Part, date: string, lang: Lang = "fr"): string {
  const t = pick(lang);
  const known = isRealDate(date);
  if (part === "avant") return known ? night(addDays(date, -1), lang) : t("Avant l’aube, le jour même", "Before dawn, the same day");
  if (part === "après") return known ? night(date, lang) : t("Après minuit, le lendemain", "After midnight, the next day");
  return known ? capital(formatDate(date, lang)) : t("Dans la journée", "During the day");
}

/** Le titre à écrire au-dessus de ce départ : une nuit commence, ou la journée après une nuit. */
export function partTitle(rows: Departure[], i: number, date: string, lang: Lang = "fr"): string | null {
  const part = partOf(rows[i].time);
  const before = i ? partOf(rows[i - 1].time) : "jour";
  return part === before ? null : partLabel(part, date, lang);
}

const vehiclesOf = (rows: Departure[]) => [...new Set(rows.map((r) => r.vehicle))];
export const vehicleChoicesIn = (lang: Lang) => fleet.map((v) => ({ id: v.id, label: shortName(v.id, lang) }));

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
export const toSay = (lang: Lang) => pick(lang)("à préciser", "to be confirmed");

const greeting = (occasion: OccasionId, lang: Lang) => {
  const { phrase } = occasionById(occasion, lang);
  return pick(lang)(`Bonjour, voici l’horaire que j’imagine pour ${phrase}.`, `Hello, here is the schedule I have in mind for ${phrase}.`);
};

export type Plan = { occasion: OccasionId; rows: Departure[]; date: string; people: string };

/**
 * L'horaire en toutes lettres. Ce qui manque est écrit « à préciser », pour que personne ne l'oublie. `mark` entoure les heures et les jours :
 * WhatsApp met en gras ce qui est entre astérisques.
 */
export function scheduleMessage({ occasion, rows, date, people }: Plan, mark = "", lang: Lang = "fr"): string {
  const t = pick(lang);
  const unknown = toSay(lang);
  const place = (s: string) => clean(s) || unknown;
  const strong = (s: string) => `${mark}${s}${mark}`;
  const facts = [
    `${t("Date\u00A0:", "Date:")} ${isRealDate(date) ? strong(formatDate(date, lang)) : unknown}`,
    `${t("Personnes\u00A0:", "People:")} ${people || unknown}`,
    `${t("Véhicules\u00A0:", "Vehicles:")} ${vehiclesOf(rows).map((id) => shortName(id, lang)).join(", ")}`,
  ];
  const runs = rows.flatMap((r, i) => {
    const run = [`${strong(readTime(r.time, lang))}  ${place(r.from)} → ${place(r.to)}`, [clean(r.who), shortName(r.vehicle, lang)].filter(Boolean).join(", ")].join("\n");
    const title = partTitle(rows, i, date, lang);
    return title ? [strong(title), run] : [run];
  });
  return [
    greeting(occasion, lang),
    facts.join("\n"),
    ...runs,
    t("Pouvez-vous me dire si c’est possible, et à quel prix\u00A0? Merci.", "Could you tell me if this is possible, and at what price? Thank you."),
  ].join("\n\n");
}

/** Au-delà, certains téléphones coupent l'adresse : l'horaire se copie, puis se colle. */
const HREF_MAX = 6000;

export function scheduleWhatsapp(plan: Plan, lang: Lang = "fr"): { href: string; tooLong: boolean } {
  // Une espace insécable pèse six signes dans une adresse, une espace simple trois.
  const href = whatsappHref(scheduleMessage(plan, "*", lang).replace(/\u00A0/g, " "));
  if (href.length <= HREF_MAX) return { href, tooLong: false };
  return { href: whatsappHref(greeting(plan.occasion, lang)), tooLong: true };
}

/** Soixante personnes ne tiennent dans aucun véhicule : le nombre exact va dans le programme, et les passagers au plus grand véhicule. */
const largest = Math.max(...fleet.map((v) => v.maxPassengers));
const crowd = (people: string, lang: Lang) => (Number(people) > largest ? `${people} ${pick(lang)("personnes", "people")}` : "");

/** La réservation en ligne, à la mise à disposition, avec ce qui est déjà connu de l'événement. */
export function reserveHref({ programme = "", date = "", people = "", more = {} }: { programme?: string; date?: string; people?: string; more?: Record<string, string> }, lang: Lang = "fr"): string {
  const query = new URLSearchParams({ type: "mise-a-disposition", ...more });
  const plan = [programme, crowd(people, lang)].filter(Boolean).join(", ");
  if (plan) query.set("arrivee", plan.replace(/\u00A0/g, " "));
  if (date) query.set("date", date);
  if (people) query.set("passagers", String(Math.min(Number(people), largest)));
  return `/reservation?${query}`;
}

const samples = new Set([...occasions, ...englishOccasions].flatMap((o) => o.rows.flatMap((r) => [r.from, r.to])));

/** Le même lien depuis l'horaire composé. Il ne porte que ce que le visiteur a changé : l'exemple n'est pas sa demande. */
export function planHref({ occasion, rows, date, people }: Plan, edited: boolean, lang: Lang = "fr"): string {
  const { label } = occasionById(occasion, lang);
  const programme = occasion !== occasions[0].id || edited || date || people ? label : "";
  if (!edited) return reserveHref({ programme, date, people }, lang);
  const [first, last] = [rows[0], rows[rows.length - 1]];
  const more: Record<string, string> = {
    heure: clock(minutes(first.time) % (24 * 60)),
    // Une heure pour le dernier trajet, dans les bornes du formulaire.
    dureeHeures: String(Math.min(14, Math.max(2, Math.ceil((minutes(last.time) - minutes(first.time)) / 60) + 1))),
  };
  const from = clean(first.from);
  // « Hôtel » ou « Gare », gardés de l'exemple, ne sont pas une adresse.
  if (from && !samples.has(from)) more.depart = from;
  const vehicles = vehiclesOf(rows);
  if (vehicles.length === 1 && Number(people) <= vehicleById(vehicles[0]).maxPassengers) more.vehicule = vehicles[0];
  const count = rows.length > 1 ? `${rows.length} ${pick(lang)("départs de", "rides from")} ${readTime(first.time, lang)} ${pick(lang)("à", "to")} ${readTime(last.time, lang)}` : "";
  return reserveHref({
    programme: [programme, count].filter(Boolean).join(", "),
    date: date && first.time >= "24" ? addDays(date, 1) : date,
    people, more,
  }, lang);
}

/** Un horaire gardé par le navigateur, relu sans lui faire confiance. */
export function readRows(raw: unknown): Departure[] | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, TEXT_MAX) : "");
  const rows = raw.slice(0, MAX_ROWS).flatMap((r: Record<string, unknown> | null, i) => {
    const vehicle = fleet.find((v) => v.id === r?.vehicle)?.id;
    if (!r || !vehicle || !/^([01]\d|2[0-8]):(00|15|30|45)$/.test(String(r.time))) return [];
    return [{ id: `garde-${i}`, time: String(r.time), vehicle, who: text(r.who), from: text(r.from), to: text(r.to) }];
  });
  return rows.length ? sortRows(rows) : null;
}
