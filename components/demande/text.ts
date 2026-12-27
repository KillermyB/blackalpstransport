import { formatDate, formatTime, nightNote, toZurich, type LocalDate } from "@/components/booking/dates";
import { international } from "@/lib/booking/phone";
import type { AskedTime, MailLeg, RequestState, TripMail } from "@/lib/email/types";
import { vehicleById } from "@/lib/fleet";
import { pick, type Lang } from "@/lib/i18n";
import { phoneIn, site } from "@/lib/site";

/**
 * Dates, numéros et messages de la page de réponse. Fonctions pures, toujours en heure suisse.
 * La page est en français ; un message au client prend la langue de sa demande.
 */

export const NOTE_MAX = 500;

const at = (iso: string) => toZurich(Date.parse(iso));
export const dayOf = (iso: string, lang: Lang = "fr") => formatDate(at(iso).date, lang);
export const timeOf = (iso: string, lang: Lang = "fr") => formatTime(at(iso).time, lang);
/** « samedi 9 janvier 2027 à 8 h 15 » */
export const momentOf = (iso: string, lang: Lang = "fr") => `${dayOf(iso, lang)} ${pick(lang)("à", "at")}\u00A0${timeOf(iso, lang)}`;
/** « , dans la nuit de vendredi à samedi » avant 5 h du matin ; vide sinon. */
export const nightOf = (iso: string, lang: Lang = "fr") => {
  const night = nightNote(at(iso).date, at(iso).time, lang);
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
export function movedTimes(t: TripMail, demande: AskedTime[] = [], lang: Lang = "fr"): { label: string; which: string; text: string }[] {
  const en = pick(lang);
  return demande.flatMap(({ sens, debut }) => {
    const leg = t.trajets.find((l) => l.sens === sens);
    if (!leg) return [];
    const say = dayOf(leg.debut) === dayOf(debut) ? timeOf : momentOf;
    const [label, which] = t.type !== "aller-retour" ? ["", ""] : sens === "aller" ? en(["Aller", "de l’aller"], ["Outward", "of the outward ride"]) : en(["Retour", "du retour"], ["Return", "of the return"]);
    return [{ label, which, text: `${say(leg.debut, lang)}, ${en("au lieu de", "instead of")} ${say(debut, lang)}` }];
  });
}

/** « L'heure du retour a changé : 11 h 30, au lieu de 10 h. », une ligne par trajet déplacé. */
export const movedText = (t: TripMail, demande?: AskedTime[], lang: Lang = "fr") =>
  movedTimes(t, demande, lang)
    .map(({ which, text }) => pick(lang)(`L’heure${which && ` ${which}`} a changé\u00A0: ${text}.`, `The time${which && ` ${which}`} has changed: ${text}.`))
    .join("\n");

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

const langOf = (t: TripMail): Lang => t.langue ?? "fr";
const summary = (t: TripMail) => {
  const lang = langOf(t);
  const say = pick(lang);
  return t.trajets
    .map((l) => {
      const label = t.trajets.length > 1 ? (l.sens === "aller" ? say("Aller\u00A0: ", "Outward: ") : say("Retour\u00A0: ", "Return: ")) : "";
      const where = l.arrivee ? `${l.depart} → ${l.arrivee}` : `${say("mise à disposition depuis", "hire by the hour from")} ${l.depart}`;
      return `${label}${momentOf(l.debut, lang)}${nightOf(l.debut, lang)}, ${where}`;
    })
    .join("\n");
};

const compose = (...parts: string[]) => parts.map((p) => p.trim()).filter(Boolean).join("\n\n");
const hello = (t: TripMail) => `${pick(langOf(t))("Bonjour", "Hello")} ${t.nom.trim()},`;
const signature = (t: TripMail) => `${site.name}, ${phoneIn(langOf(t))}`;

/** Pour poser une question avant de répondre. */
export const questionMessage = (t: TripMail) =>
  compose(
    `${hello(t)} ${pick(langOf(t))(`ici ${site.name}, au sujet de votre demande ${t.reference}\u00A0:`, `this is ${site.name}, about your request ${t.reference}:`)}`,
    summary(t),
  );

const openings: Record<Exclude<RequestState, "attente">, [fr: string, en: string]> = {
  confirme: ["votre trajet est confirmé.", "your ride is confirmed."],
  refuse: ["nous ne sommes malheureusement pas disponibles pour ce trajet.", "unfortunately we are not available for this ride."],
  annule: ["nous devons malheureusement annuler ce trajet.", "unfortunately we have to cancel this ride."],
};

/** La réponse elle-même, quand l'e-mail n'est pas parti. */
export const answerMessage = (t: TripMail, state: Exclude<RequestState, "attente">, note: string, demande: AskedTime[] = []) => {
  const lang = langOf(t);
  const say = pick(lang);
  return compose(
    `${hello(t)} ${say(...openings[state])}`,
    state === "confirme" ? movedText(t, demande, lang) : "",
    `${summary(t)}${state === "confirme" ? `\n${say("Véhicule\u00A0:", "Vehicle:")} ${vehicleById(t.vehicule, lang).name}` : ""}\n${say("Référence\u00A0:", "Reference:")} ${t.reference}`,
    note,
    signature(t),
  );
};
