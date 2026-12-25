import { bookingConfig, bookingSchema, tripTypes, type BookingInput, type TripType } from "@/lib/booking/types";
import { fleet, vehicleById, type Vehicle, type VehicleId } from "@/lib/fleet";
import { addDays, formatDate, formatTime, isRealDate, type LocalDate } from "./dates";
import { isTransportHub } from "./places";

export type Draft = {
  type: TripType;
  depart: string;
  arrivee: string;
  passagers: number;
  fauteuils: number;
  vol: string;
  bagages: string;
  dureeHeures: number;
  vehicule: VehicleId | null;
  /** Vrai si le visiteur a choisi le véhicule lui-même ; sinon il est proposé selon le groupe. */
  choisi: boolean;
  date: string;
  heure: string;
  retourDate: string;
  retourHeure: string;
};
export type Contact = { nom: string; email: string; telephone: string; message: string; site: string };
export type FieldName = keyof BookingInput;
export type Errors = Partial<Record<FieldName, string>>;

export const tripTypeLabels: Record<TripType, string> = {
  "aller-simple": "Aller simple",
  "aller-retour": "Aller-retour",
  "mise-a-disposition": "Mise à disposition",
};

export const emptyDraft: Draft = {
  type: "aller-simple", depart: "", arrivee: "", passagers: 2, fauteuils: 0, vol: "", bagages: "", dureeHeures: 4,
  vehicule: "classe-v", choisi: false, date: "", heure: "", retourDate: "", retourHeure: "",
};
export const emptyContact: Contact = { nom: "", email: "", telephone: "", message: "", site: "" };

export const MAX_PASSENGERS = Math.max(...fleet.map((v) => v.maxPassengers));
export const MAX_WHEELCHAIRS = 4;
export const adaptedVehicle = vehicleById("pmr");

/** Pourquoi ce véhicule ne convient pas ; `null` s'il convient. */
export function vehicleIssue(v: Vehicle, d: Pick<Draft, "passagers" | "fauteuils">): string | null {
  if (d.fauteuils > 0 && v.id !== "pmr") return "Sans accès pour fauteuil roulant";
  if (d.passagers > v.maxPassengers) return `Trop petit pour ${d.passagers} passagers`;
  return null;
}

/** Le plus petit véhicule où un groupe tient avec ses bagages ; la Classe S reste un choix. */
export const suggestVehicle = (d: Pick<Draft, "passagers" | "fauteuils">): VehicleId | null =>
  (["classe-v", "sprinter", "pmr"] as const).find((id) => !vehicleIssue(vehicleById(id), d)) ?? null;

/** Applique une modification et garde l'ensemble cohérent. */
export function patchDraft(prev: Draft, patch: Partial<Draft>): Draft {
  const d = { ...prev, ...patch };
  if (patch.fauteuils !== undefined) d.passagers = Math.max(d.passagers, d.fauteuils);
  else d.fauteuils = Math.min(d.fauteuils, d.passagers);
  if (patch.vehicule && patch.choisi === undefined) d.choisi = true;
  if (!d.choisi || !d.vehicule || vehicleIssue(vehicleById(d.vehicule), d)) {
    d.choisi = false;
    d.vehicule = suggestVehicle(d);
  }
  return d;
}

type Raw = Record<string, unknown>;
const str = (v: unknown, max: number) => (typeof v === "string" ? v.trim().slice(0, max) : undefined);
const int = (v: unknown, min: number, max: number) => {
  const n = typeof v === "number" ? v : typeof v === "string" && v.trim() ? Number(v) : NaN;
  return Number.isInteger(n) ? Math.min(max, Math.max(min, n)) : undefined;
};

/**
 * Nettoie des valeurs venues de l'adresse ou du navigateur : tout ce qui est
 * absent ou invalide est ignoré.
 */
export function readDraft(raw: Raw, today: LocalDate): Partial<Draft> {
  const day = (v: unknown) => {
    const s = str(v, 10);
    return s && isRealDate(s) && s >= today && s < addDays(today, bookingConfig.maxDaysAhead) ? s : undefined;
  };
  const hour = (v: unknown) => {
    const s = str(v, 5);
    return s && /^([01]\d|2[0-3]):(00|15|30|45)$/.test(s) ? s : undefined;
  };
  const date = day(raw.date);
  const retourDate = day(raw.retourDate);
  const out: Partial<Draft> = {
    type: tripTypes.find((t) => t === raw.type),
    depart: str(raw.depart, 160),
    arrivee: str(raw.arrivee, 160),
    passagers: int(raw.passagers, 1, MAX_PASSENGERS),
    fauteuils: int(raw.fauteuils ?? (raw.vehicule === "pmr" ? 1 : undefined), 0, MAX_WHEELCHAIRS),
    vol: str(raw.vol, 20),
    bagages: str(raw.bagages, 120),
    dureeHeures: int(raw.dureeHeures, 2, 14),
    vehicule: fleet.find((v) => v.id === raw.vehicule)?.id,
    // Un brouillon garde un véhicule seulement proposé ; un lien le choisit.
    choisi: raw.choisi === false ? false : undefined,
    date,
    heure: date && hour(raw.heure),
    retourDate,
    retourHeure: retourDate && hour(raw.retourHeure),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined && v !== "")) as Partial<Draft>;
}

const KEY = "black-alps-reservation";

/** Brouillon gardé le temps de l'onglet, sans les coordonnées. */
export const draftStorage = {
  load(): Raw {
    try {
      const v: unknown = JSON.parse(sessionStorage.getItem(KEY) ?? "null");
      return v && typeof v === "object" ? (v as Raw) : {};
    } catch {
      return {};
    }
  },
  save(d: Draft) {
    try {
      sessionStorage.setItem(KEY, JSON.stringify(d));
    } catch {}
  },
  clear() {
    try {
      sessionStorage.removeItem(KEY);
    } catch {}
  },
};

export const showsTransportNumber = (d: Pick<Draft, "depart" | "arrivee">) =>
  isTransportHub(d.depart) || isTransportHub(d.arrivee);

/** Corps envoyé au serveur ; les champs sans objet pour ce type de trajet sont omis. */
export function toInput(d: Draft, c: Contact): BookingInput {
  return {
    type: d.type,
    depart: d.depart,
    arrivee: d.arrivee,
    date: d.date,
    heure: d.heure,
    ...(d.type === "aller-retour" && {
      retourDate: d.retourDate || undefined,
      retourHeure: d.retourHeure || undefined,
    }),
    ...(d.type === "mise-a-disposition" && { dureeHeures: d.dureeHeures }),
    vehicule: d.vehicule as VehicleId,
    passagers: d.passagers,
    fauteuils: d.fauteuils,
    bagages: d.bagages,
    vol: showsTransportNumber(d) ? d.vol : "",
    ...c,
  };
}

/** Ordre des champs dans la page. */
export const fieldOrder: FieldName[] = [
  "type", "depart", "arrivee", "vol", "date", "heure", "dureeHeures", "retourDate", "retourHeure",
  "passagers", "fauteuils", "vehicule", "nom", "telephone", "email", "bagages", "message",
];
/** Champ en erreur le plus haut dans la page. */
export const firstError = (errors: Errors) => fieldOrder.find((f) => errors[f]);

const valid = {
  depart: "Granges", arrivee: "Sion", date: "2030-01-01", heure: "10:00", vehicule: "classe-v", passagers: 1,
  fauteuils: 0, bagages: "", vol: "", nom: "Black Alps", email: "a@example.com", telephone: "0790000000", message: "", site: "",
} as const;

/**
 * Erreurs du schéma partagé, dans les mots du formulaire. Les règles croisées de zod
 * ne tournent que si chaque champ est valide : la seconde passe remplace les
 * champs fautifs pour les obtenir aussi.
 */
export function schemaErrors(d: Draft, c: Contact): Errors {
  const errors: Errors = {};
  let input: Raw = { ...toInput(d, c) };
  for (let pass = 0; pass < 2; pass++) {
    const result = bookingSchema.safeParse(input);
    if (result.success) break;
    const wrong: Raw = {};
    for (const issue of result.error.issues) {
      const f = issue.path[0] as FieldName;
      errors[f] ??= issue.message;
      wrong[f] = (valid as Raw)[f];
    }
    input = { ...input, ...wrong };
  }
  if (errors.vehicule) errors.vehicule = "Choisissez un véhicule.";
  const { fauteuils, passagers } = d;
  if (fauteuils > 0 && passagers > adaptedVehicle.maxPassengers)
    errors.passagers = `Le Sprinter adapté accueille jusqu’à ${adaptedVehicle.maxPassengers} passagers. Pour un groupe plus grand, appelez-nous.`;
  return errors;
}

export type Row = { label: string; value: string };

/** Le trajet en clair : récapitulatif, confirmation et message WhatsApp. */
export function tripRows(d: Draft): { trip: Row[]; schedule: Row[] } {
  const at = (date: string, time: string) => (date ? formatDate(date) + (time ? ` à ${formatTime(time)}` : "") : "");
  const people =
    `${d.passagers}${d.fauteuils ? `, dont ${d.fauteuils} en fauteuil roulant` : ""}`;
  const chartered = d.type === "mise-a-disposition";
  const rows = (list: [string, string | false][]) =>
    list.filter(([, v]) => v).map(([label, value]) => ({ label, value: value as string }));
  return {
    trip: rows([
      ["Trajet", tripTypeLabels[d.type] + (chartered ? `, ${d.dureeHeures}\u00A0heures` : "")],
      ["Départ", d.depart.trim()],
      [chartered ? "Programme" : "Arrivée", d.arrivee.trim()],
      ["Vol ou train", showsTransportNumber(d) && d.vol.trim()],
      ["Passagers", people],
      ["Bagages", d.bagages.trim()],
    ]),
    schedule: rows([
      ["Véhicule", d.vehicule ? vehicleById(d.vehicule).name : ""],
      [d.type === "aller-retour" ? "Aller" : "Date", at(d.date, d.heure)],
      ["Retour", d.type === "aller-retour" && at(d.retourDate, d.retourHeure)],
    ]),
  };
}

export function whatsappMessage(d: Draft, c: Contact): string {
  const { trip, schedule } = tripRows(d);
  const lines = (list: Row[]) => list.map((r) => `${r.label}\u00A0: ${r.value}`).join("\n");
  const contact = lines(
    [
      { label: "Nom", value: c.nom.trim() },
      { label: "Téléphone", value: c.telephone.trim() },
      { label: "E-mail", value: c.email.trim() },
      { label: "Message", value: c.message.trim() },
    ].filter((r) => r.value),
  );
  return [
    "Bonjour, je souhaite réserver un trajet.",
    lines(trip),
    lines(schedule),
    contact,
    "Pouvez-vous me confirmer le prix et la disponibilité\u00A0? Merci.",
  ].filter(Boolean).join("\n\n");
}
