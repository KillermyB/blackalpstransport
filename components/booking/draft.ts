import { bookingConfig, bookingSchema, tripTypes, type BookingInput, type TripType } from "@/lib/booking/types";
import { cleanPasted, wholeCharacters } from "@/lib/booking/clean";
import { fleet, vehicleById, type Vehicle, type VehicleId } from "@/lib/fleet";
import { addDays, formatDate, formatTime, isRealDate, type LocalDate } from "./dates";
import { isTransportHub, normalize } from "./places";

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
export type Contact = { nom: string; email: string; telephone: string; message: string; /** Champ piège */ ba_controle: string };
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
export const emptyContact: Contact = { nom: "", email: "", telephone: "", message: "", ba_controle: "" };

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
const str = (v: unknown, max: number) => (typeof v === "string" ? wholeCharacters(v.trim().slice(0, max)) : undefined);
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
  // Une heure quelconque est ramenée au quart d'heure le plus proche, sans changer de jour.
  const hour = (v: unknown) => {
    const m = /^([01]?\d|2[0-3]):([0-5]\d)$/.exec(str(v, 5) ?? "");
    if (!m) return undefined;
    const step = bookingConfig.stepMinutes;
    const min = Math.min(1440 - step, Math.round((Number(m[1]) * 60 + Number(m[2])) / step) * step);
    return `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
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
    // L'heure peut être choisie avant le jour.
    heure: hour(raw.heure),
    retourDate,
    retourHeure: hour(raw.retourHeure),
  };
  return Object.fromEntries(Object.entries(out).filter(([, v]) => v !== undefined && v !== "")) as Partial<Draft>;
}

/** Brouillon du navigateur, puis valeurs du lien suivi : le lien l'emporte. */
export function mergeDraft(stored: Partial<Draft>, link: Partial<Draft>): Draft {
  const kept = { ...stored };
  const forget = (...keys: (keyof Draft)[]) => keys.forEach((k) => delete kept[k]);
  const same = (a = "", b = "") => normalize(a) === normalize(b);
  // Une autre date rend caduques les heures du brouillon.
  if (link.date && link.date !== stored.date) forget("heure", "retourDate", "retourHeure");
  // Un autre groupe rend caduc le véhicule du brouillon, pas celui du lien.
  if (link.passagers && link.passagers !== stored.passagers && !link.vehicule) forget("vehicule", "choisi", "fauteuils");
  if (link.vehicule) {
    forget("choisi");
    // « Réserver la Classe S » après un brouillon pour sept : le véhicule demandé l'emporte, le groupe se recompte.
    const group = { passagers: 0, fauteuils: 0, ...stored, ...link };
    if (vehicleIssue(vehicleById(link.vehicule), group)) forget("passagers", "fauteuils");
  }
  // Le programme d'une mise à disposition n'est pas une adresse d'arrivée, et l'inverse.
  const chartered = (type?: TripType) => type === "mise-a-disposition";
  if (link.arrivee && !link.type && chartered(stored.type)) forget("type");
  if (link.type && !link.arrivee && chartered(link.type) !== chartered(stored.type)) forget("arrivee");
  // Un lien vers le véhicule adapté compte un fauteuil ; le brouillon peut en compter plus.
  if (link.vehicule === "pmr" && (stored.fauteuils ?? 0) > 1) link = { ...link, fauteuils: stored.fauteuils };
  // « Réserver vers Zermatt » alors que le brouillon part de Zermatt.
  if (link.arrivee && !link.depart && same(link.arrivee, stored.depart)) forget("depart");
  if (link.depart && !link.arrivee && same(link.depart, stored.arrivee)) forget("arrivee");
  return patchDraft(emptyDraft, { ...kept, ...link });
}

const KEY = "black-alps-reservation";
const SENT_KEY = "black-alps-envoi";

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

export type Sent = { reference: string; draft: Draft; /** La copie pour le client est partie */ emailSent: boolean };

/** Demande envoyée, gardée pour le retour sur l'onglet : un téléphone recharge volontiers la page entre-temps. */
export const sentStorage = {
  load(): Sent | null {
    try {
      const v = JSON.parse(sessionStorage.getItem(SENT_KEY) ?? "null") as { reference?: unknown; draft?: Raw; emailSent?: unknown } | null;
      const day = str(v?.draft?.date, 10);
      const reference = str(v?.reference, 40);
      if (!v?.draft || !reference || !day || !isRealDate(day)) return null;
      return { reference, draft: patchDraft(emptyDraft, readDraft(v.draft, day)), emailSent: v.emailSent !== false };
    } catch {
      return null;
    }
  },
  save(sent: Sent) {
    try {
      sessionStorage.setItem(SENT_KEY, JSON.stringify(sent));
    } catch {}
  },
  clear() {
    try {
      sessionStorage.removeItem(SENT_KEY);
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
    telephone: cleanPasted(c.telephone),
    email: cleanPasted(c.email),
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
  fauteuils: 0, bagages: "", vol: "", nom: "Black Alps", email: "a@example.com", telephone: "0790000000", message: "", ba_controle: "",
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
  return { ...errors, ...groupErrors(d) };
}

/** Aucun véhicule ne convient : le groupe dépasse le Sprinter adapté. */
export const groupErrors = (d: Pick<Draft, "passagers" | "fauteuils">): Errors =>
  d.fauteuils > 0 && d.passagers > adaptedVehicle.maxPassengers
    ? { passagers: `Avec un fauteuil roulant, le Sprinter adapté accueille jusqu’à ${adaptedVehicle.maxPassengers} passagers.` }
    : {};

export type Row = { label: string; value: string };

/** Le trajet en clair : récapitulatif, confirmation et message WhatsApp. */
export function tripRows(d: Draft): { trip: Row[]; schedule: Row[] } {
  const at = (date: string, time: string) => (date ? formatDate(date) + (time ? ` à\u00A0${formatTime(time)}` : "") : "");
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
      { label: "Téléphone", value: cleanPasted(c.telephone) },
      { label: "E-mail", value: cleanPasted(c.email) },
      { label: "Message", value: c.message.trim() },
    ].filter((r) => r.value),
  );
  return wholeCharacters([
    "Bonjour, je souhaite réserver un trajet.",
    lines(trip),
    lines(schedule),
    contact,
    "Pouvez-vous me confirmer le prix et la disponibilité\u00A0? Merci.",
  ].filter(Boolean).join("\n\n"));
}
