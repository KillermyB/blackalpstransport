import { formatDate, formatTime, nightNote, toZurich, type LocalDate } from "@/components/booking/dates";
import { international } from "@/lib/booking/phone";
import type { AskedTime, MailLeg, RequestState, TripMail } from "@/lib/email/types";
import { vehicleById } from "@/lib/fleet";
import { site } from "@/lib/site";

/** Dates, numéros et messages de la page de réponse. Fonctions pures, toujours en heure suisse. */

export const NOTE_MAX = 500;

const at = (iso: string) => toZurich(Date.parse(iso));
export const dayOf = (iso: string) => formatDate(at(iso).date);
export const timeOf = (iso: string) => formatTime(at(iso).time);
/** « samedi 9 janvier 2027 à 8 h 15 » */
export const momentOf = (iso: string) => `${dayOf(iso)} à\u00A0${timeOf(iso)}`;
/** « , dans la nuit de vendredi à samedi » avant 5 h du matin ; vide sinon. */
export const nightOf = (iso: string) => {
  const night = nightNote(at(iso).date, at(iso).time);
  return night && `, ${night}`;
};

const utcDay = (d: LocalDate) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;

/** « demain », « dans 15 jours » ; vide quand le départ est passé. */
export function distance(iso: string, now: number): string {
  if (Date.parse(iso) < now) return "";
  const days = utcDay(at(iso).date) - utcDay(toZurich(now).date);
  return days === 0 ? "aujourd’hui" : days === 1 ? "demain" : `dans ${days}\u00A0jours`;
}

export const hoursOf = (leg: MailLeg) => Math.round((Date.parse(leg.fin) - Date.parse(leg.debut)) / 3_600_000);

/** Null quand l'indicatif ne se devine pas : le message, avec son nom, partirait chez un inconnu. */
export function chatHref(phone: string, text: string): string | null {
  const number = international(phone);
  return number && `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
}

/** Heures que l'entreprise a changées dans son agenda : « 11 h 30, au lieu de 10 h », avec le jour s'il change aussi. */
export function movedTimes(t: TripMail, demande: AskedTime[] = []): { label: string; which: string; text: string }[] {
  return demande.flatMap(({ sens, debut }) => {
    const leg = t.trajets.find((l) => l.sens === sens);
    if (!leg) return [];
    const say = dayOf(leg.debut) === dayOf(debut) ? timeOf : momentOf;
    const [label, which] = t.type !== "aller-retour" ? ["", ""] : sens === "aller" ? ["Aller", "de l’aller"] : ["Retour", "du retour"];
    return [{ label, which, text: `${say(leg.debut)}, au lieu de ${say(debut)}` }];
  });
}

/**
 * Ce que ce navigateur sait de plus que le site : une réponse donnée ici, que rien d'autre n'a notée.
 * Un trajet confirmé peut encore être annulé, le reste ne change plus.
 */
export function settled(site: { etat: RequestState }, here: RequestState | undefined): { etat?: RequestState; annulable?: boolean; rappel?: undefined } {
  const later = here === "refuse" || here === "annule" ? site.etat !== "refuse" && site.etat !== "annule" : here === "confirme" && site.etat === "attente";
  return later ? { etat: here, annulable: false, rappel: undefined } : {};
}

export const mapsHref = (from: string, to: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`;

export const people = (t: Pick<TripMail, "passagers" | "fauteuils">) =>
  `${t.passagers}${t.fauteuils ? `, dont ${t.fauteuils} en fauteuil roulant` : ""}`;

const summary = (t: TripMail) =>
  t.trajets
    .map((l) => {
      const label = t.trajets.length > 1 ? (l.sens === "aller" ? "Aller\u00A0: " : "Retour\u00A0: ") : "";
      const where = l.arrivee ? `${l.depart} → ${l.arrivee}` : `mise à disposition depuis ${l.depart}`;
      return `${label}${momentOf(l.debut)}${nightOf(l.debut)}, ${where}`;
    })
    .join("\n");

const compose = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join("\n\n");
const hello = (t: TripMail) => `Bonjour ${t.nom.trim()},`;
const signature = `${site.name}, ${site.phone}`;

/** Pour poser une question avant de répondre. */
export const questionMessage = (t: TripMail) =>
  compose(`${hello(t)} ici ${site.name}, au sujet de votre demande ${t.reference}\u00A0:`, summary(t));

const openings: Record<Exclude<RequestState, "attente">, string> = {
  confirme: "votre trajet est confirmé.",
  refuse: "nous ne sommes malheureusement pas disponibles pour ce trajet.",
  annule: "nous devons malheureusement annuler ce trajet.",
};

/** La réponse elle-même, quand l'e-mail n'est pas parti. */
export const answerMessage = (t: TripMail, state: Exclude<RequestState, "attente">, note: string, demande: AskedTime[] = []) =>
  compose(
    `${hello(t)} ${openings[state]}`,
    state === "confirme" ? movedTimes(t, demande).map(({ which, text }) => `L’heure${which && ` ${which}`} a changé\u00A0: ${text}.`).join("\n") : "",
    `${summary(t)}${state === "confirme" ? `\nVéhicule\u00A0: ${vehicleById(t.vehicule).name}` : ""}\nRéférence\u00A0: ${t.reference}`,
    note,
    signature,
  );
