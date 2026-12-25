import { formatDate, formatTime, toZurich, type LocalDate } from "@/components/booking/dates";
import type { MailLeg, RequestState, TripMail } from "@/lib/email/types";
import { vehicleById } from "@/lib/fleet";
import { site } from "@/lib/site";

/** Dates, numéros et messages de la page de réponse. Fonctions pures, toujours en heure suisse. */

export const NOTE_MAX = 500;

const at = (iso: string) => toZurich(Date.parse(iso));
export const dayOf = (iso: string) => formatDate(at(iso).date);
export const timeOf = (iso: string) => formatTime(at(iso).time);
/** « samedi 9 janvier 2027 à 8 h 15 » */
export const momentOf = (iso: string) => `${dayOf(iso)} à\u00A0${timeOf(iso)}`;

const utcDay = (d: LocalDate) => Date.parse(`${d}T00:00:00Z`) / 86_400_000;

/** « demain », « dans 15 jours » ; vide quand le départ est passé. */
export function distance(iso: string, now: number): string {
  if (Date.parse(iso) < now) return "";
  const days = utcDay(at(iso).date) - utcDay(toZurich(now).date);
  return days === 0 ? "aujourd’hui" : days === 1 ? "demain" : `dans ${days}\u00A0jours`;
}

export const hoursOf = (leg: MailLeg) => Math.round((Date.parse(leg.fin) - Date.parse(leg.debut)) / 3_600_000);

/**
 * Numéro au format international, sans le +. Un numéro qui commence par un seul 0 est lu
 * comme suisse ; le « (0) » écrit après l'indicatif est retiré.
 */
export function intlPhone(phone: string): string {
  const s = phone.replace(/\(0\)/g, "").replace(/[^\d+]/g, "");
  if (s.startsWith("+")) return s.replace(/\D/g, "");
  const digits = s.replace(/\D/g, "");
  if (digits.startsWith("00")) return digits.slice(2);
  return digits.startsWith("0") ? `41${digits.slice(1)}` : digits;
}

export const callHref = (phone: string) => `tel:+${intlPhone(phone)}`;
export const chatHref = (phone: string, text: string) => `https://wa.me/${intlPhone(phone)}?text=${encodeURIComponent(text)}`;

export const mapsHref = (from: string, to: string) =>
  `https://www.google.com/maps/dir/?api=1&origin=${encodeURIComponent(from)}&destination=${encodeURIComponent(to)}`;

export const people = (t: Pick<TripMail, "passagers" | "fauteuils">) =>
  `${t.passagers}${t.fauteuils ? `, dont ${t.fauteuils} en fauteuil roulant` : ""}`;

const summary = (t: TripMail) =>
  t.trajets
    .map((l) => {
      const label = t.trajets.length > 1 ? (l.sens === "aller" ? "Aller\u00A0: " : "Retour\u00A0: ") : "";
      const where = l.arrivee ? `${l.depart} → ${l.arrivee}` : `mise à disposition depuis ${l.depart}`;
      return `${label}${momentOf(l.debut)}, ${where}`;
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
export const answerMessage = (t: TripMail, state: Exclude<RequestState, "attente">, note: string) =>
  compose(
    `${hello(t)} ${openings[state]}`,
    `${summary(t)}${state === "confirme" ? `\nVéhicule\u00A0: ${vehicleById(t.vehicule).name}` : ""}\nRéférence\u00A0: ${t.reference}`,
    note,
    signature,
  );
