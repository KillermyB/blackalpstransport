import { formatDate, formatTime } from "@/components/booking/dates";
import { fleet, vehicleById, type VehicleId } from "@/lib/fleet";
import { whatsappHref } from "@/lib/site";

/** L'horaire d'un événement, composé par le visiteur. Fonctions pures. */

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
      ["15:45", "classe-v", "La famille et les témoins", "Église", "Photos"],
      ["17:30", "sprinter", "Les invités", "Apéritif", "Salle"],
      ["23:00", "sprinter", "Premier retour", "Salle", "Hôtel"],
    ]),
  },
  {
    id: "anniversaire", label: "Anniversaire", phrase: "un anniversaire",
    rows: day("anniversaire", [
      ["18:30", "sprinter", "Les invités", "Gare", "Restaurant"],
      ["22:30", "sprinter", "Premier retour", "Restaurant", "Gare"],
      ["00:30", "classe-v", "Dernier retour", "Restaurant", "Maison"],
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

export const weddingDay = occasions[0].rows;
export const occasionById = (id: OccasionId) => occasions.find((o) => o.id === id)!;

export const MAX_ROWS = 10;
export const TEXT_MAX = 60;
/** Avant 5 h du matin, on est encore dans la soirée de la veille. */
const DAWN = 5 * 60;
const DAY = 24 * 60;

/** Minutes depuis 5 h du matin : l'ordre réel de la journée. */
const rank = (time: string) => (Number(time.slice(0, 2)) * 60 + Number(time.slice(3)) - DAWN + DAY) % DAY;
const clock = (r: number) => {
  const min = (r + DAWN) % DAY;
  return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
};

export const sortRows = (rows: Departure[]) => [...rows].sort((a, b) => rank(a.time) - rank(b.time));

/** Décale toute la journée ; `null` si un départ passait d'un jour à l'autre. */
export function shiftRows(rows: Departure[], minutes: number): Departure[] | null {
  const moved = rows.map((r) => rank(r.time) + minutes);
  return moved.every((r) => r >= 0 && r < DAY) ? rows.map((r, i) => ({ ...r, time: clock(moved[i]) })) : null;
}

/** Le départ suivant repart d'où le dernier s'est arrêté, une heure plus tard. */
export function nextRow(rows: Departure[], id: string): Departure {
  const last = rows[rows.length - 1];
  return { ...last, id, time: clock(Math.min(rank(last.time) + 60, DAY - 15)), from: last.to, to: "" };
}

const many = (n: number, word: string) => `${n}\u00A0${word}${n > 1 ? "s" : ""}`;

/** « 5 départs, 3 véhicules, de 13 h 30 à 23 h » */
export function summary(rows: Departure[]): string {
  const [first, last] = [rows[0].time, rows[rows.length - 1].time];
  const hours = first === last ? `à\u00A0${formatTime(first)}` : `de\u00A0${formatTime(first)} à\u00A0${formatTime(last)}`;
  return `${many(rows.length, "départ")}, ${many(vehiclesOf(rows).length, "véhicule")}, ${hours}`;
}

export const vehiclesOf = (rows: Departure[]) => [...new Set(rows.map((r) => r.vehicle))];
export const shortName = (id: VehicleId) => vehicleById(id).name.replace("Mercedes ", "").replace("Classe ", "Classe\u00A0");
export const vehicleChoices = fleet.map((v) => ({ id: v.id, label: shortName(v.id) }));

const clean = (s: string) => s.replace(/\s+/g, " ").trim();
const place = (s: string) => clean(s) || "à préciser";

export type Plan = { occasion: OccasionId; rows: Departure[]; date: string; people: string };

export function scheduleMessage({ occasion, rows, date, people }: Plan): string {
  const facts = [date && `Date\u00A0: ${formatDate(date)}`, people && `Personnes\u00A0: ${people}`].filter(Boolean);
  const runs = rows.map((r) => {
    const who = clean(r.who);
    return `${formatTime(r.time)}, ${shortName(r.vehicle)}\u00A0: ${place(r.from)} → ${place(r.to)}${who ? ` (${who})` : ""}`;
  });
  return [
    `Bonjour, voici l’horaire que j’imagine pour ${occasionById(occasion).phrase}.`,
    facts.join("\n"),
    runs.join("\n"),
    "Pouvez-vous me dire si c’est possible, et à quel prix\u00A0? Merci.",
  ].filter(Boolean).join("\n\n");
}

export const scheduleWhatsapp = (plan: Plan) => whatsappHref(scheduleMessage(plan));

/** Limite du champ « Destination ou programme » de la réservation. */
export const PROGRAMME_MAX = 160;

export function programme(rows: Departure[]): string {
  const runs = rows.map((r) => `${formatTime(r.time)} ${place(r.from)} → ${place(r.to)}`);
  let text = "";
  for (const [i, run] of runs.entries()) {
    const next = text ? `${text}, ${run}` : run;
    // Un horaire trop long s'arrête sur un trajet entier.
    if (next.length > PROGRAMME_MAX - (i < runs.length - 1 ? 3 : 0)) return text ? `${text}, …` : `${run.slice(0, PROGRAMME_MAX - 1)}…`;
    text = next;
  }
  return text;
}

/** Mots des exemples : ce ne sont pas des adresses, la réservation doit encore demander le lieu. */
const generic = new Set(occasions.flatMap((o) => o.rows.flatMap((r) => [r.from, r.to])));

export function reservationHref({ rows, date, people }: Plan): string {
  const [first, last] = [rows[0], rows[rows.length - 1]];
  const q = new URLSearchParams({ type: "mise-a-disposition" });
  const from = clean(first.from);
  if (from && !generic.has(from)) q.set("depart", from);
  q.set("arrivee", programme(rows));
  if (date) q.set("date", date);
  q.set("heure", first.time);
  q.set("dureeHeures", String(Math.min(14, Math.max(2, Math.ceil((rank(last.time) - rank(first.time)) / 60) + 1))));
  if (Number(people)) q.set("passagers", String(Math.min(16, Number(people))));
  // Une demande en ligne porte sur un seul véhicule : celui qui roule le plus.
  const runs = (id: VehicleId) => rows.filter((r) => r.vehicle === id).length;
  q.set("vehicule", vehiclesOf(rows).reduce((a, b) => (runs(b) > runs(a) ? b : a)));
  return `/reservation?${q}`;
}

/** Un horaire gardé par le navigateur, relu sans lui faire confiance. */
export function readRows(raw: unknown): Departure[] | null {
  if (!Array.isArray(raw) || !raw.length) return null;
  const text = (v: unknown) => (typeof v === "string" ? v.slice(0, TEXT_MAX) : "");
  const rows = raw.slice(0, MAX_ROWS).flatMap((r: Record<string, unknown> | null, i) => {
    const vehicle = fleet.find((v) => v.id === r?.vehicle)?.id;
    if (!r || !vehicle || !/^([01]\d|2[0-3]):(00|15|30|45)$/.test(String(r.time))) return [];
    return [{ id: `garde-${i}`, time: String(r.time), vehicle, who: text(r.who), from: text(r.from), to: text(r.to) }];
  });
  return rows.length ? sortRows(rows) : null;
}
