import "server-only";
import { createHash } from "node:crypto";
import { isConfigured as isCalendarConfigured, readEvent, writeEvent, type EventState } from "@/lib/booking/google";
import { eveningBefore, morningAfter } from "@/lib/booking/time";
import { site } from "@/lib/site";
import { confirmedCalendar } from "./calendar";
import { requestLink } from "./link";
import { cancelEmail, companyAddress, sendEmail } from "./resend";
import { confirmationEntreprise, demandeAvis, rappelVeille, trajetAnnule, trajetConfirme, trajetIndisponible } from "./templates";
import { sealToken, type Reminder, type Token } from "./token";
import type { AskedTime, Email, RequestAction, RequestResponse, RequestState, TripMail } from "./types";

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
  | { ok: false; reason: "wrong_link" }
  /** Le client a corrigé sa demande : ce lien montre l'ancienne version. */
  | { ok: false; reason: "corrected" }
  | { ok: false; reason: "past" };

const MAX_AHEAD_MS = 30 * 86_400_000;
const MIN_AHEAD_MS = 5 * 60_000;
const MAX_ANSWERS = 1000;
const answers = new Map<string, Answer>();
/** Derniers rappels programmés pour une référence : confirmer une version corrigée remplace ceux de la première. */
const scheduled = new Map<string, { key: string; rappels: Reminder[] }>();

function keep<T>(map: Map<string, T>, key: string, value: T) {
  if (map.size >= MAX_ANSWERS) map.delete(map.keys().next().value!);
  map.set(key, value);
}
const remember = (key: string, answer: Answer) => keep(answers, key, answer);

/**
 * Propre à chaque e-mail « à confirmer » : une demande renvoyée après un refus,
 * ou corrigée, attend sa propre réponse. Le lien de la confirmation garde la même clé.
 */
const requestKey = ({ trip, cree }: Token) => {
  const hash = createHash("sha256").update(JSON.stringify([trip.email.toLowerCase(), cree])).digest("hex");
  return `demande/${trip.reference}/${hash.slice(0, 24)}`;
};

const toClient = (t: TripMail, email: Email) => ({ to: t.email, replyTo: site.email, email });

/** Inscrit la réponse dans l'agenda ; null quand il n'est pas relié. */
const updateCalendar = async (reference: string, statut: Decided) => (isCalendarConfigured() ? writeEvent(reference, statut) : null);

const order: Record<RequestState, number> = { attente: 0, confirme: 1, refuse: 2, annule: 2 };

/**
 * L'état le plus avancé entre le lien, l'agenda et la mémoire : l'agenda a pu
 * manquer la dernière réponse, et cette instance n'a pas forcément vu les autres.
 */
async function currentState(token: Token, timeoutMs?: number) {
  const kept = answers.get(requestKey(token));
  const event = isCalendarConfigured() ? await readEvent(token.trip.reference, timeoutMs) : null;
  const etat = [kept?.etat, event?.statut, token.etat].reduce<RequestState>((a, b) => (b && order[b] > order[a] ? b : a), "attente");
  return {
    etat,
    event,
    /** Ce que la mémoire sait de cette réponse-là */
    kept: kept?.etat === etat ? kept : undefined,
    corrected: etat === "attente" && !!token.print && !!event?.empreinte && !event.empreinte.startsWith(token.print),
  };
}

/** Le trajet aux heures de l'agenda, où l'entreprise a pu le déplacer avant de répondre. La durée ne change pas. */
function atCalendarTimes(trip: TripMail, event: EventState | null): { trip: TripMail; demande: AskedTime[] } {
  const demande: AskedTime[] = [];
  const trajets = trip.trajets.map((leg) => {
    const start = Date.parse(event?.trajets.find((t) => t.sens === leg.sens)?.debut ?? leg.debut);
    const shift = start - Date.parse(leg.debut);
    if (!shift) return leg;
    demande.push({ sens: leg.sens, debut: leg.debut });
    return { ...leg, debut: new Date(start).toISOString(), fin: new Date(Date.parse(leg.fin) + shift).toISOString() };
  });
  return { trip: { ...trip, trajets }, demande };
}

/** Ouvre la demande sans rien changer : son état d'aujourd'hui, pas celui du jour où le lien est parti. */
export async function readRequest(token: Token): Promise<Success> {
  // Un agenda lent ne doit pas retenir la page : sans lui, elle montre ce que dit le lien.
  const { etat, event, kept, corrected } = await currentState(token, 4_000);
  if (etat === "attente") {
    const { trip, demande } = atCalendarTimes(token.trip, event);
    return { ok: true, etat, trip, ...(demande.length > 0 && { demande }), ...(corrected && { corrigee: true }) };
  }
  const trip = token.etat === "confirme" ? token.trip : atCalendarTimes(token.trip, event).trip;
  if (etat !== "confirme") return { ok: true, etat, trip };
  if (token.etat === "confirme") return { ok: true, etat, trip, annulable: true, rappel: nextReminder(token.rappels) };
  return { ok: true, etat, trip, annulable: !!kept?.jeton, ...(kept?.jeton && { jeton: kept.jeton }), ...(kept?.rappel !== undefined && { rappel: kept.rappel }) };
}

const already = (trip: TripMail, a: Answer): Success => ({
  ok: true,
  etat: a.etat,
  trip,
  deja: true,
  annulable: a.etat === "confirme" && !!a.jeton,
  ...(a.jeton && { jeton: a.jeton }),
  ...(a.rappel !== undefined && { rappel: a.rappel }),
});

/** Le premier rappel de la veille ; l'entreprise n'a pas à s'occuper de la demande d'avis. */
const nextReminder = (list: Reminder[]) => list.find((r) => r.sens !== "avis")?.envoi ?? null;

/** Un rappel par trajet, la veille à 18:00, quand Resend accepte de le garder jusque-là ; et le lendemain du dernier, une demande d'avis, à chaque client. */
async function scheduleReminders(key: string, trip: TripMail, note: string, now: number): Promise<Reminder[]> {
  const mails = [
    ...trip.trajets.map(({ sens, debut }) => ({ sens, at: eveningBefore(new Date(debut)), email: () => rappelVeille(trip, { sens, note }), label: "rappel de la veille" })),
    { sens: "avis" as const, at: morningAfter(new Date(Math.max(...trip.trajets.map((l) => Date.parse(l.fin))))), email: () => demandeAvis(trip), label: "demande d’avis" },
  ];
  const planned = await Promise.all(
    mails.map(async ({ sens, at, email, label }): Promise<Reminder | null> => {
      if (!at || at.getTime() < now + MIN_AHEAD_MS || at.getTime() > now + MAX_AHEAD_MS) return null;
      const sent = await sendEmail(
        { ...toClient(trip, email()), scheduledAt: at },
        { key: `${key}/rappel-${sens}`, label, budgetMs: 12_000 },
      );
      return sent.ok ? { sens, id: sent.id, envoi: at.toISOString() } : null;
    }),
  );
  return planned.filter((r) => r !== null).sort((a, b) => a.envoi.localeCompare(b.envoi));
}

async function confirm(request: Request, { cree, print }: Token, trip: TripMail, demande: AskedTime[], key: string, note: string): Promise<Outcome> {
  const calendar = Buffer.from(confirmedCalendar(trip, cree, demande), "utf8").toString("base64");
  const sent = await sendEmail(
    { ...toClient(trip, trajetConfirme(trip, { note, demande })), attachments: [{ filename: "trajet-black-alps.ics", content: calendar }] },
    { key: `${key}/reponse`, label: "confirmation au client" },
  );
  if (!sent.ok) return { ok: false, reason: sent.error === "already_sent" ? "answered" : "not_sent" };
  remember(key, { etat: "confirme" });

  // Le client est prévenu : la suite peut échouer sans remettre en cause la confirmation.
  const earlier = scheduled.get(trip.reference);
  const [rappels, agenda] = await Promise.all([
    scheduleReminders(key, trip, note, Date.now()),
    updateCalendar(trip.reference, "confirme"),
    ...(earlier && earlier.key !== key ? earlier.rappels.map((r) => cancelEmail(r.id)) : []),
  ]);
  keep(scheduled, trip.reference, { key, rappels });
  const rappel = nextReminder(rappels);
  const jeton = sealToken({ etat: "confirme", rappels, cree, print, trip }) ?? undefined;
  remember(key, { etat: "confirme", jeton, rappel });
  if (jeton)
    await sendEmail(
      { to: companyAddress(), replyTo: trip.email, email: confirmationEntreprise(trip, { lien: requestLink(request, jeton), rappel }) },
      { key: `${key}/confirmation-entreprise`, label: "confirmation à l’entreprise", budgetMs: 10_000 },
    );
  return { ok: true, etat: "confirme", trip, emailClient: true, rappel, agenda, annulable: !!jeton, jeton };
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

const isPast = (trip: TripMail) => trip.trajets.every((l) => Date.parse(l.debut) < Date.now());

/** Exécute une action de la page /demande. Le jeton est déjà ouvert et vérifié. `seen` : les heures que la page montrait. */
export async function answerRequest(request: Request, token: Token, action: Exclude<RequestAction, "lire">, note: string, seen?: string[]): Promise<Outcome> {
  const key = requestKey(token);
  const { etat, event, kept, corrected } = await currentState(token);

  if (action === "annuler") {
    if (token.etat === "confirme" && etat !== "annule" && isPast(token.trip)) return { ok: false, reason: "past" };
    if (token.etat === "confirme") return cancel(token, key, note, etat === "annule");
    return etat === "refuse" || etat === "annule" ? already(token.trip, { etat }) : { ok: false, reason: "wrong_link" };
  }
  if (etat !== "attente") return already(token.etat === "confirme" ? token.trip : atCalendarTimes(token.trip, event).trip, kept ?? { etat });
  if (corrected) return { ok: false, reason: "corrected" };

  const { trip, demande } = atCalendarTimes(token.trip, event);
  if (isPast(trip)) return { ok: false, reason: "past" };
  // Un refus répond à ce que le client a demandé, une confirmation dit l'heure retenue.
  if (action === "refuser") return decline(token, key, note);
  // Agenda lent à l'ouverture, ou trajet déplacé depuis : l'entreprise voit cette heure avant que le client ne la reçoive.
  if (seen && trip.trajets.some((l, i) => l.debut !== seen[i]))
    return event ? { ok: true, etat, trip, ...(demande.length > 0 && { demande }) } : { ok: false, reason: "not_sent" };
  return confirm(request, token, trip, demande, key, note);
}
