import { bookingConfig, bookingSchema, tripTypes, type BookingInput, type TripType } from "@/lib/booking/types";
import { flightRows } from "@/lib/booking/flights";
import { pick, type Lang } from "@/lib/i18n";
import { cleanPasted, normalize, wholeCharacters } from "@/lib/booking/clean";
import { fleet, shortName, vehicleById, type Vehicle, type VehicleId } from "@/lib/fleet";
import { site } from "@/lib/site";
import { addDays, formatDate, formatDayMonth, formatTime, isRealDate, nightNote, type LocalDate } from "./dates";
import { isTransportHub } from "./places";

export type Draft = {
  type: TripType;
  depart: string;
  arrivee: string;
  /** Nom à écrire sur le panneau d'accueil, composé sur la page Business et VIP */
  panneau: string;
  passagers: number;
  fauteuils: number;
  vol: string;
  /** Aller-retour seulement ; `vol` est alors celui de l'aller */
  volRetour: string;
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

const englishTypes: Record<TripType, string> = { "aller-simple": "One way", "aller-retour": "Return trip", "mise-a-disposition": "Hire by the hour" };
export const tripTypeLabel = (type: TripType, lang: Lang = "fr") => pick(lang)(tripTypeLabels, englishTypes)[type];

export const emptyDraft: Draft = {
  type: "aller-simple", depart: "", arrivee: "", panneau: "", passagers: 2, fauteuils: 0, vol: "", volRetour: "", bagages: "", dureeHeures: 4,
  vehicule: "classe-v", choisi: false, date: "", heure: "", retourDate: "", retourHeure: "",
};
export const emptyContact: Contact = { nom: "", email: "", telephone: "", message: "", ba_controle: "" };

export const MAX_PASSENGERS = Math.max(...fleet.map((v) => v.maxPassengers));
export const MAX_WHEELCHAIRS = 4;
export const adaptedVehicle = vehicleById("pmr");

/** « la Classe V », « le Sprinter », « the V-Class » */
export const theVehicle = (id: VehicleId, lang: Lang = "fr") =>
  lang === "en" ? `the ${shortName(id, lang)}` : `${shortName(id).startsWith("Classe") ? "la" : "le"} ${shortName(id)}`;

/** « 6 passagers, dont 2 en fauteuil roulant » ; `bare` : le nombre seul, quand le libellé dit déjà « Passagers ». */
export function party(d: Pick<Draft, "passagers" | "fauteuils">, lang: Lang = "fr", bare = false): string {
  const t = pick(lang);
  const plural = d.passagers > 1 ? "s" : "";
  const people = bare ? `${d.passagers}` : `${d.passagers}\u00A0${t("passager", "passenger")}${plural}`;
  const seated = t(`dont ${d.fauteuils} en fauteuil roulant`, `including ${d.fauteuils} wheelchair user${d.fauteuils > 1 ? "s" : ""}`);
  return d.fauteuils ? `${people}, ${seated}` : people;
}

/** Pourquoi ce véhicule ne convient pas ; `null` s'il convient. */
export function vehicleIssue(v: Vehicle, d: Pick<Draft, "passagers" | "fauteuils">, lang: Lang = "fr"): string | null {
  const t = pick(lang);
  if (d.fauteuils > 0 && v.id !== "pmr") return t("Sans accès pour fauteuil roulant", "No wheelchair access");
  if (d.passagers > v.maxPassengers) return t(`Trop petit pour ${d.passagers} passagers`, `Too small for ${d.passagers} passengers`);
  return null;
}

/**
 * Véhicules où le groupe tient, dans l'ordre où on les propose. Le Sprinter adapté
 * reste à ceux qui en ont besoin.
 */
export const suitable = (d: Pick<Draft, "passagers" | "fauteuils">): VehicleId[] =>
  (d.fauteuils > 0 ? (["pmr"] as const) : (["classe-v", "classe-s", "sprinter"] as const)).filter((id) => !vehicleIssue(vehicleById(id), d));

/** La Classe V, puis le Sprinter quand le groupe n'y tient plus ; la Classe S reste un choix. */
export const suggestVehicle = (d: Pick<Draft, "passagers" | "fauteuils">): VehicleId | null => suitable(d)[0] ?? null;

/** Véhicules dont l'agenda compte : celui que le visiteur a choisi, sinon tous ceux qui conviennent. */
export const vehicleOptions = (d: Draft): VehicleId[] => (d.choisi && d.vehicule ? [d.vehicule] : suitable(d));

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
/** Tout tient sur une ligne : un retour à la ligne glissé dans un lien ajouterait des lignes au message. */
const str = (v: unknown, max: number) => (typeof v === "string" ? wholeCharacters(v.trim().replace(/\s+/g, " ").slice(0, max)) : undefined);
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
    panneau: str(raw.panneau, 200),
    passagers: int(raw.passagers, 1, MAX_PASSENGERS),
    fauteuils: int(raw.fauteuils ?? (raw.vehicule === "pmr" ? 1 : undefined), 0, MAX_WHEELCHAIRS),
    vol: str(raw.vol, 40),
    volRetour: str(raw.volRetour, 40),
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
  // Une heure calculée pour un vol ne se colle pas au jour d'un ancien brouillon.
  if (link.heure && !link.date) forget("date", "retourDate", "retourHeure");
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
  // La durée se demande avec l'heure : la question du jour reste à remplir.
  if (chartered(link.type) && !chartered(stored.type) && !link.dureeHeures) forget("heure");
  // Un lien vers le véhicule adapté compte un fauteuil ; le brouillon peut en compter plus.
  if (link.vehicule === "pmr" && (stored.fauteuils ?? 0) > 1) link = { ...link, fauteuils: stored.fauteuils };
  // « Réserver vers Zermatt » alors que le brouillon part de Zermatt.
  if (link.arrivee && !link.depart && same(link.arrivee, stored.depart)) forget("depart");
  if (link.depart && !link.arrivee && same(link.depart, stored.arrivee)) forget("arrivee");
  // Un panneau attend quelqu'un à un endroit précis : un autre départ est un autre accueil.
  if (link.depart && !same(link.depart, stored.depart)) forget("panneau");
  return patchDraft(emptyDraft, { ...kept, ...link });
}

const KEY = "black-alps-reservation";
const SENT_KEY = "black-alps-envoi";
const HANDOFF_KEY = "black-alps-whatsapp";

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
      const draft = readKept(v?.draft);
      const reference = str(v?.reference, 40);
      return draft && reference ? { reference, draft, emailSent: v?.emailSent !== false } : null;
    } catch {
      return null;
    }
  },
  save(sent: Sent) {
    try {
      sessionStorage.setItem(SENT_KEY, JSON.stringify(sent));
    } catch {}
  },
};

/** Un trajet relu tel qu'il est parti, avec son véhicule, même si son jour est passé depuis. */
function readKept(raw: Raw | undefined): Draft | null {
  const day = str(raw?.date, 10);
  if (!raw || !day || !isRealDate(day)) return null;
  const kept = readDraft(raw, day);
  return { ...patchDraft(emptyDraft, kept), ...(kept.vehicule && { vehicule: kept.vehicule }) };
}

/**
 * Trajet confié à WhatsApp : au retour, le téléphone a souvent rechargé la page.
 * Ni nom ni message ici, comme le promet la page « Protection des données ».
 */
export const handoffStorage = {
  load: (): Draft | null => {
    try {
      return readKept(JSON.parse(sessionStorage.getItem(HANDOFF_KEY) ?? "null") as Raw | undefined);
    } catch {
      return null;
    }
  },
  save(d: Draft) {
    try {
      sessionStorage.setItem(HANDOFF_KEY, JSON.stringify(d));
    } catch {}
  },
  clear() {
    try {
      sessionStorage.removeItem(HANDOFF_KEY);
    } catch {}
  },
};

export const showsTransportNumber = (d: Pick<Draft, "depart" | "arrivee">) =>
  isTransportHub(d.depart) || isTransportHub(d.arrivee);

/** Le nom du panneau voyage en tête du message, « Panneau » dans les deux langues : le serveur et l'agenda n'ont pas de champ pour lui. */
const messageWithBoard = (d: Draft, c: Contact) => [d.panneau && `Panneau\u00A0: ${d.panneau}`, c.message.trim()].filter(Boolean).join("\n\n");

/** Corps envoyé au serveur ; les champs sans objet pour ce type de trajet sont omis. */
export function toInput(d: Draft, c: Contact, langue: Lang = "fr"): BookingInput {
  return {
    langue,
    type: d.type,
    depart: d.depart,
    arrivee: d.arrivee,
    date: d.date,
    heure: d.heure,
    ...(d.type === "aller-retour" && {
      retourDate: d.retourDate || undefined,
      retourHeure: d.retourHeure || undefined,
      volRetour: showsTransportNumber(d) ? d.volRetour : "",
    }),
    ...(d.type === "mise-a-disposition" && { dureeHeures: d.dureeHeures }),
    vehicule: d.vehicule as VehicleId,
    passagers: d.passagers,
    fauteuils: d.fauteuils,
    bagages: d.bagages,
    vol: showsTransportNumber(d) ? d.vol : "",
    ...c,
    message: messageWithBoard(d, c),
    telephone: cleanPasted(c.telephone),
    email: cleanPasted(c.email),
  };
}

/** Ordre des champs dans la page. */
export const fieldOrder: FieldName[] = [
  "type", "depart", "arrivee", "date", "heure", "dureeHeures", "retourDate", "retourHeure",
  "passagers", "fauteuils", "vehicule", "nom", "telephone", "email", "vol", "volRetour", "bagages", "message",
];
/** Champ en erreur le plus haut dans la page. */
export const firstError = (errors: Errors) => fieldOrder.find((f) => errors[f]);

const valid = {
  depart: "Granges", arrivee: "Sion", date: "2030-01-01", heure: "10:00", vehicule: "classe-v", passagers: 1,
  fauteuils: 0, bagages: "", vol: "", volRetour: "", nom: "Black Alps", email: "a@example.com", telephone: "0790000000", message: "", ba_controle: "",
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

/** « Granges → Verbier » ; à la mise à disposition, un lieu puis un programme : « Sion, dîner à Verbier ». */
export const routeText = (d: Draft) =>
  [d.depart.trim(), d.arrivee.trim()].filter(Boolean).join(d.type === "mise-a-disposition" ? ", " : " → ");

/** `key` : ce que dit la ligne, quelle que soit la langue de son libellé */
type RowKey = "type" | "depart" | "arrivee" | "programme" | "panneau" | "vol" | "passagers" | "bagages" | "vehicule" | "aller" | "retour";
export type Row = { key: RowKey; label: string; value: string };
type Line = Omit<Row, "key">;
/** « Départ : Granges », « Pick-up: Granges » */
export const rowLines = (list: Line[], lang: Lang = "fr") => list.map((r) => `${r.label}${pick(lang)("\u00A0:", ":")} ${r.value}`).join("\n");

/** Le trajet en clair : récapitulatif, confirmation et message WhatsApp. */
export function tripRows(d: Draft, lang: Lang = "fr"): { trip: Row[]; schedule: Row[] } {
  const t = pick(lang);
  const at = (date: string, time: string) => {
    const night = nightNote(date, time, lang);
    return (date ? formatDate(date, lang) + (time ? ` ${t("à", "at")}\u00A0${formatTime(time, lang)}` : "") : "") + (night && `, ${night}`);
  };
  const chartered = d.type === "mise-a-disposition";
  const rows = (list: [RowKey, string, string | false][]) =>
    list.filter(([, , v]) => v).map(([key, label, value]) => ({ key, label, value: value as string }));
  return {
    trip: rows([
      ["type", t("Trajet", "Ride"), tripTypeLabel(d.type, lang) + (chartered ? `, ${d.dureeHeures}\u00A0${t("heures", "hours")}` : "")],
      ["depart", t("Départ", "Pick-up"), d.depart.trim()],
      [chartered ? "programme" : "arrivee", chartered ? t("Programme", "Plan") : t("Arrivée", "Destination"), d.arrivee.trim()],
      ["panneau", t("Panneau", "Name board"), d.panneau],
      ...(showsTransportNumber(d) ? flightRows(d, undefined, lang) : []).map((r): [RowKey, string, string] => ["vol", r.label, r.value.trim()]),
      ["passagers", t("Passagers", "Passengers"), party(d, lang, true)],
      ["bagages", t("Bagages", "Luggage"), d.bagages.trim()],
    ]),
    schedule: rows([
      ["vehicule", t("Véhicule", "Vehicle"), d.vehicule ? vehicleById(d.vehicule, lang).name : ""],
      ["aller", d.type === "aller-retour" ? t("Aller", "Outward") : "Date", at(d.date, d.heure)],
      ["retour", t("Retour", "Return"), d.type === "aller-retour" && at(d.retourDate, d.retourHeure)],
    ]),
  };
}

export function whatsappMessage(d: Draft, c: Contact, lang: Lang = "fr"): string {
  const t = pick(lang);
  const { trip, schedule } = tripRows(d, lang);
  const lines = (list: Line[]) => rowLines(list, lang);
  const contact = lines(
    [
      { label: t("Nom", "Name"), value: c.nom.trim() },
      { label: t("Téléphone", "Phone"), value: cleanPasted(c.telephone) },
      { label: t("E-mail", "Email"), value: cleanPasted(c.email) },
      { label: "Message", value: c.message.trim() },
    ].filter((r) => r.value),
  );
  return wholeCharacters([
    t("Bonjour, je souhaite réserver un trajet.", "Hello, I would like to book a ride."),
    lines(trip),
    lines(schedule),
    contact,
    t("Pouvez-vous me confirmer le prix et la disponibilité\u00A0? Merci.", "Could you confirm the price and that you are available? Thank you."),
  ].filter(Boolean).join("\n\n"));
}

/** La même demande par e-mail, pour qui n'a pas WhatsApp sous la main. */
export function mailRequestHref(d: Draft, c: Contact, lang: Lang = "fr"): string {
  const subject = [pick(lang)("Demande de trajet", "Ride request"), routeText(d), d.date && formatDayMonth(d.date, lang)].filter(Boolean).join(", ");
  const body = whatsappMessage(d, c, lang).replaceAll("\n", "\r\n");
  return `mailto:${site.email}?subject=${encodeURIComponent(wholeCharacters(subject))}&body=${encodeURIComponent(body)}`;
}
