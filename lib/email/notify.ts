import "server-only";
import { fingerprint } from "@/lib/booking/details";
import { isConfigured as isCalendarConfigured, sendContact } from "@/lib/booking/google";
import { composeReview } from "@/components/reviews/message";
import { site } from "@/lib/site";
import { requestLink } from "./link";
import { companyAddress, isEmailConfigured, sendEmail, type SendResult } from "./resend";
import { demandeRecue, messageRecu, nouveauMessage, nouvelAvis, nouvelleDemande } from "./templates";
import { sealToken } from "./token";
import type { ContactMail, ReviewMail, TripMail } from "./types";

/** Un e-mail déjà parti lors d'un premier essai est un e-mail parti. */
const isSent = (r: SendResult) => r.ok || r.error === "already_sent";

const COPIES_MAX = 5;
const COPIES_WINDOW_MS = 6 * 3_600_000;
const MAX_KEYS = 5000;
const copies = new Map<string, { count: number; resetAt: number }>();

/**
 * Le formulaire accepte n'importe quelle adresse : sans limite, il pourrait
 * servir à inonder la boîte de quelqu'un. Compteur en mémoire, propre à chaque
 * instance du serveur ; la limite par adresse IP s'y ajoute.
 */
function mayCopy(address: string): boolean {
  const now = Date.now();
  const key = address.toLowerCase();
  const entry = copies.get(key);
  if (entry && entry.resetAt > now) return ++entry.count <= COPIES_MAX;
  if (copies.size >= MAX_KEYS) {
    for (const [k, v] of copies) if (v.resetAt <= now) copies.delete(k);
    if (copies.size >= MAX_KEYS) copies.clear();
  }
  copies.set(key, { count: 1, resetAt: now + COPIES_WINDOW_MS });
  return true;
}

export type Notified = { company: boolean; client: boolean };
export type Sending = {
  /** Empreinte de la demande */
  print: string;
  /** Inscrite dans l'agenda */
  agenda: boolean;
  /** Elle remplace une demande envoyée plus tôt */
  corrected?: boolean;
  /** Numéro de la correction dans l'agenda */
  version?: number;
};
/** Sans agenda, la même demande renvoyée plus tard doit arriver : l'entreprise a pu la refuser, puis s'arranger par téléphone. */
const RESEND_MS = 10 * 60_000;
const sends = new Map<string, { print: string; at: number; version: number }>();

/**
 * Sans agenda : l'envoi auquel cette demande appartient. Renvoyée telle quelle dans les dix
 * minutes, c'est le même. Corrigée, ou remise comme avant une correction, c'en est un autre :
 * le dernier e-mail reçu dit toujours ce que le client veut.
 */
function sendOf(reference: string, print: string, now: number) {
  const last = sends.get(reference);
  if (last?.print === print && now - last.at < RESEND_MS) return last;
  if (sends.size >= MAX_KEYS) sends.clear();
  const send = { print, at: now, version: last ? last.version + 1 : 0 };
  sends.set(reference, send);
  return send;
}

/** Nouvelle demande : l'entreprise d'abord, c'est ce message qui compte ; la copie du client ensuite. */
export async function notifyBooking(request: Request, trip: TripMail, { print, agenda, corrected = false, version = 0 }: Sending): Promise<Notified> {
  // Une correction défaite porte la même empreinte que la première demande : la version les distingue.
  const send = agenda ? { at: Date.now(), version } : sendOf(trip.reference, print, Date.now());
  const jeton = sealToken({ etat: "attente", rappels: [], cree: send.at, print: print.slice(0, 12), trip });
  const key = `demande/${trip.reference}/${print.slice(0, 40)}/${agenda ? "" : `${Math.floor(send.at / RESEND_MS)}-`}${send.version}`;
  let company = false;
  if (jeton) {
    const email = nouvelleDemande(trip, { lien: requestLink(request, jeton), agenda, corrected });
    company = isSent(await sendEmail({ to: companyAddress(), replyTo: trip.email, email }, { key: `${key}/entreprise`, label: "nouvelle demande", budgetMs: 12_000 }));
  } else {
    console.error("[e-mails] nouvelle demande : lien impossible à créer");
  }
  // La demande est déjà dans l'agenda : la boîte Gmail prend le relais pour prévenir l'entreprise.
  if (!company && agenda) {
    const text = `La demande ${trip.reference} est inscrite dans l’agenda. L’e-mail habituel, avec le bouton de réponse, n’a pas pu partir. Répondez au client directement.`;
    company = (await sendContact({ nom: trip.nom, email: trip.email, telephone: trip.telephone, message: text }, 12_000)).ok;
  }
  if (!company && !agenda) return { company, client: false };

  const client =
    mayCopy(trip.email) &&
    isSent(
      await sendEmail(
        { to: trip.email, replyTo: site.email, email: demandeRecue(trip) },
        { key: `${key}/client`, label: "copie de la demande", budgetMs: 10_000 },
      ),
    );
  return { company, client };
}

/** Message du formulaire de contact. */
export async function notifyContact(contact: ContactMail): Promise<Notified> {
  const key = `contact/${fingerprint(contact).slice(0, 40)}`;
  let company = isSent(
    await sendEmail(
      { to: companyAddress(), replyTo: contact.email, email: nouveauMessage(contact) },
      { key: `${key}/entreprise`, label: "message du site" },
    ),
  );
  if (!company && isCalendarConfigured()) company = (await sendContact(contact)).ok;
  if (!company) return { company, client: false };
  const client =
    mayCopy(contact.email) &&
    isSent(
      await sendEmail(
        { to: contact.email, replyTo: site.email, email: messageRecu(contact) },
        { key: `${key}/client`, label: "accusé de réception", budgetMs: 10_000 },
      ),
    );
  return { company, client };
}

/** Avis d'un client, à l'entreprise seulement. Sans Resend, ou s'il refuse, il passe par la boîte Gmail. */
export async function notifyReview(review: ReviewMail): Promise<boolean> {
  if (isEmailConfigured()) {
    const key = `avis/${fingerprint(review).slice(0, 40)}`;
    if (isSent(await sendEmail({ to: companyAddress(), replyTo: review.email, email: nouvelAvis(review) }, { key, label: "avis du site" }))) return true;
  }
  if (!isCalendarConfigured()) return false;
  const { nom, email, langue } = review;
  return (await sendContact({ nom, email, telephone: "", message: composeReview(review, langue) })).ok;
}
