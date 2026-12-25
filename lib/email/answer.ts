import "server-only";
import { createHash } from "node:crypto";
import { eventStatus, isConfigured as isCalendarConfigured } from "@/lib/booking/google";
import { eveningBefore } from "@/lib/booking/time";
import { site } from "@/lib/site";
import { confirmedCalendar } from "./calendar";
import { requestLink } from "./link";
import { cancelEmail, companyAddress, sendEmail } from "./resend";
import { confirmationEntreprise, rappelVeille, trajetAnnule, trajetConfirme, trajetIndisponible } from "./templates";
import { sealToken, type Reminder, type Token } from "./token";
import type { Email, RequestAction, RequestResponse, TripMail } from "./types";

/**
 * Réponse de l'entreprise à une demande, sans base de données.
 *
 * Trois gardes empêchent d'écrire deux fois au client : la clé d'envoi de
 * Resend, valable 24 heures ; la mémoire de l'instance ; et, quand l'agenda est
 * relié, l'état inscrit dans l'événement, qui ne s'efface pas.
 */

type Decided = "confirme" | "refuse" | "annule";
type Answer = { etat: Decided; jeton?: string; rappel?: string | null };
type Success = Extract<RequestResponse, { ok: true }>;
export type Outcome =
  | Success
  | { ok: false; reason: "not_sent" }
  /** Une réponse est déjà partie, sans que l'on sache laquelle. */
  | { ok: false; reason: "answered" }
  /** L'annulation demande le lien reçu après la confirmation, qui porte les rappels. */
  | { ok: false; reason: "wrong_link" };

const MAX_AHEAD_MS = 30 * 86_400_000;
const MIN_AHEAD_MS = 5 * 60_000;
const MAX_ANSWERS = 1000;
const answers = new Map<string, Answer>();

function remember(key: string, answer: Answer) {
  if (answers.size >= MAX_ANSWERS) answers.delete(answers.keys().next().value!);
  answers.set(key, answer);
}

/** Propre à une demande : une référence de cinq signes peut, rarement, servir deux fois. */
const requestKey = (t: TripMail) => {
  const hash = createHash("sha256").update(JSON.stringify([t.email.toLowerCase(), t.trajets.map((l) => l.debut)])).digest("hex");
  return `demande/${t.reference}/${hash.slice(0, 24)}`;
};

const toClient = (t: TripMail, email: Email) => ({ to: t.email, replyTo: site.email, email });

/** Inscrit la réponse dans l'agenda ; null quand il n'est pas relié. */
const updateCalendar = async (reference: string, statut: Decided) =>
  isCalendarConfigured() ? (await eventStatus(reference, statut)).ok : null;

/** Réponse déjà donnée, si on la connaît. */
async function knownAnswer(key: string, reference: string): Promise<Answer | null> {
  const kept = answers.get(key);
  if (kept) return kept;
  if (!isCalendarConfigured()) return null;
  const status = await eventStatus(reference);
  return status.ok && status.statut !== "attente" ? { etat: status.statut } : null;
}

const already = (trip: TripMail, a: Answer): Success => ({
  ok: true,
  etat: a.etat,
  trip,
  deja: true,
  ...(a.jeton && { jeton: a.jeton }),
  ...(a.rappel !== undefined && { rappel: a.rappel }),
});

/** Un rappel par trajet, la veille à 18:00, quand Resend accepte de le garder jusque-là. */
async function scheduleReminders(key: string, trip: TripMail, note: string, now: number): Promise<Reminder[]> {
  const planned = await Promise.all(
    trip.trajets.map(async ({ sens, debut }): Promise<Reminder | null> => {
      const at = eveningBefore(new Date(debut));
      if (!at || at.getTime() < now + MIN_AHEAD_MS || at.getTime() > now + MAX_AHEAD_MS) return null;
      const sent = await sendEmail(
        { ...toClient(trip, rappelVeille(trip, { sens, note })), scheduledAt: at },
        { key: `${key}/rappel-${sens}`, label: "rappel de la veille", budgetMs: 12_000 },
      );
      return sent.ok ? { sens, id: sent.id, envoi: at.toISOString() } : null;
    }),
  );
  return planned.filter((r) => r !== null).sort((a, b) => a.envoi.localeCompare(b.envoi));
}

async function confirm(request: Request, { trip, cree }: Token, key: string, note: string): Promise<Outcome> {
  const calendar = Buffer.from(confirmedCalendar(trip, cree), "utf8").toString("base64");
  const sent = await sendEmail(
    { ...toClient(trip, trajetConfirme(trip, { note })), attachments: [{ filename: "trajet-black-alps.ics", content: calendar }] },
    { key: `${key}/reponse`, label: "confirmation au client" },
  );
  if (!sent.ok) return { ok: false, reason: sent.error === "already_sent" ? "answered" : "not_sent" };
  remember(key, { etat: "confirme" });

  // Le client est prévenu : la suite peut échouer sans remettre en cause la confirmation.
  const [rappels, agenda] = await Promise.all([
    scheduleReminders(key, trip, note, Date.now()),
    updateCalendar(trip.reference, "confirme"),
  ]);
  const rappel = rappels[0]?.envoi ?? null;
  const jeton = sealToken({ etat: "confirme", rappels, cree, trip }) ?? undefined;
  remember(key, { etat: "confirme", jeton, rappel });
  if (jeton)
    await sendEmail(
      { to: companyAddress(), replyTo: trip.email, email: confirmationEntreprise(trip, { lien: requestLink(request, jeton), rappel }) },
      { key: `${key}/confirmation-entreprise`, label: "confirmation à l’entreprise", budgetMs: 10_000 },
    );
  return { ok: true, etat: "confirme", trip, emailClient: true, rappel, agenda, jeton };
}

async function decline({ trip }: Token, key: string, note: string): Promise<Outcome> {
  // Même clé que la confirmation : une demande ne reçoit qu'une réponse.
  const sent = await sendEmail(toClient(trip, trajetIndisponible(trip, { note })), { key: `${key}/reponse`, label: "refus au client" });
  if (!sent.ok) return { ok: false, reason: sent.error === "already_sent" ? "answered" : "not_sent" };
  remember(key, { etat: "refuse" });
  return { ok: true, etat: "refuse", trip, emailClient: true, agenda: await updateCalendar(trip.reference, "refuse") };
}

async function cancel({ trip, rappels }: Token, key: string, note: string, done: boolean): Promise<Outcome> {
  // Les rappels d'abord : le client ne doit pas être attendu à un trajet annulé.
  const now = Date.now();
  const kept = await Promise.all(
    rappels.filter((r) => Date.parse(r.envoi) > now).map(async (r) => ((await cancelEmail(r.id)).ok ? null : r.envoi)),
  );
  const rappel = kept.find((r) => r !== null) ?? null;
  if (done) return already(trip, { etat: "annule", rappel });

  const sent = await sendEmail(toClient(trip, trajetAnnule(trip, { note })), { key: `${key}/annulation`, label: "annulation au client" });
  if (!sent.ok && sent.error !== "already_sent") return { ok: false, reason: "not_sent" };
  remember(key, { etat: "annule" });
  const agenda = await updateCalendar(trip.reference, "annule");
  return { ok: true, etat: "annule", trip, ...(sent.ok ? { emailClient: true } : { deja: true }), rappel, agenda };
}

/** Exécute une action de la page /demande. Le jeton est déjà ouvert et vérifié. */
export async function answerRequest(request: Request, token: Token, action: Exclude<RequestAction, "lire">, note: string): Promise<Outcome> {
  const key = requestKey(token.trip);
  const known = await knownAnswer(key, token.trip.reference);

  if (action === "annuler") {
    if (token.etat === "confirme") return cancel(token, key, note, known?.etat === "annule");
    return known && known.etat !== "confirme" ? already(token.trip, known) : { ok: false, reason: "wrong_link" };
  }
  if (known) return already(token.trip, known);
  // Lien de la confirmation : la réponse a déjà été donnée.
  if (token.etat === "confirme") return already(token.trip, { etat: "confirme" });
  return action === "confirmer" ? confirm(request, token, key, note) : decline(token, key, note);
}
