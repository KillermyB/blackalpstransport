import "server-only";
import { fleet, type VehicleId } from "@/lib/fleet";
import { fingerprint, type BookingDetails } from "./details";
import type { ContactInput } from "./types";

/**
 * Client de l'application Google Apps Script installée dans le compte Gmail de
 * l'entreprise (integrations/google-apps-script/Code.gs).
 */

const TIMEOUT_MS = 20_000;

type Failure = {
  ok: false;
  error:
    | "not_configured"
    /** Pas de réponse à temps, ou agenda occupé par un autre envoi : un nouvel essai suffit. */
    | "timeout"
    | "network"
    /** Page HTML de Google : mauvais accès de déploiement, erreur du script ou quota atteint. */
    | "bad_response"
    /** Un autre trajet occupe le véhicule. */
    | "conflict"
    /** Le trajet corrigé est déjà confirmé au client. */
    | "confirmed"
    /** Trop de demandes sans réponse pour cette adresse e-mail. */
    | "too_many"
    /** Autre refus du script : unauthorized, not_installed, invalid, not_found, error */
    | "refused";
  /** Trajet en conflit, quand error vaut conflict */
  sens?: "aller" | "retour";
};
type Success<T> = { ok: true } & T;
type ScriptError = { ok: false; error?: unknown; sens?: unknown };

/** Une adresse /dev ou une page de l'éditeur ne répondrait pas au site. */
function isScriptUrl(value: string): boolean {
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return false;
  }
  if (url.protocol === "https:" && url.hostname === "script.google.com") return url.pathname.endsWith("/exec");
  return process.env.NODE_ENV !== "production" && ["localhost", "127.0.0.1"].includes(url.hostname);
}

function config(): { url: string; secret: string } | null {
  const url = process.env.GOOGLE_SCRIPT_URL?.trim();
  const secret = process.env.GOOGLE_SCRIPT_SECRET?.trim();
  if (!url || !secret) return null;
  if (!isScriptUrl(url)) {
    console.error("[agenda] GOOGLE_SCRIPT_URL doit être l’adresse de l’application Web, terminée par /exec.");
    return null;
  }
  return { url, secret };
}

export const isConfigured = () => config() !== null;

async function call<T extends object>(
  action: string,
  payload: object,
  isValid: (data: Record<string, unknown>) => boolean,
  timeoutMs = TIMEOUT_MS,
): Promise<Success<T> | Failure> {
  const settings = config();
  if (!settings) return { ok: false, error: "not_configured" };
  // Les journaux ne contiennent que l'action et le type d'erreur : ni secret, ni coordonnées.
  const fail = (error: Failure["error"], detail: string): Failure => {
    console.error(`[agenda] ${action} : ${detail}`);
    return { ok: false, error };
  };

  let status: number;
  let text: string;
  try {
    // Apps Script répond par une redirection 302 vers script.googleusercontent.com :
    // fetch la suit en GET, sans renvoyer le corps ni donc le secret.
    const response = await fetch(settings.url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...payload, action, secret: settings.secret }),
      redirect: "follow",
      cache: "no-store",
      signal: AbortSignal.timeout(timeoutMs),
    });
    status = response.status;
    text = await response.text();
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    return name === "TimeoutError" || name === "AbortError"
      ? fail("timeout", "pas de réponse dans le délai")
      : fail("network", "connexion impossible");
  }

  let data: unknown;
  try {
    data = JSON.parse(text);
  } catch {
    return fail("bad_response", `réponse illisible (HTTP ${status}), vérifier le déploiement et l’accès « Tout le monde »`);
  }
  if (typeof data !== "object" || data === null) return fail("bad_response", "réponse inattendue");
  const result = data as Record<string, unknown>;
  if (result.ok === true) return isValid(result) ? (result as Success<T>) : fail("bad_response", "réponse incomplète");

  const { error, sens } = result as ScriptError;
  if (error === "conflict") return { ok: false, error: "conflict", sens: sens === "retour" ? "retour" : "aller" };
  if (error === "confirmed" || error === "too_many") return { ok: false, error };
  if (error === "locked") return fail("timeout", "agenda occupé par un autre envoi");
  const known = ["unauthorized", "not_installed", "invalid", "not_found", "error"].find((e) => e === error);
  return fail("refused", `refus du script (${known ?? "inconnu"})`);
}

const isRange = (r: unknown): r is { start: string; end: string } => {
  const { start, end } = (r ?? {}) as Record<string, unknown>;
  return typeof start === "string" && typeof end === "string" && !isNaN(Date.parse(start)) && !isNaN(Date.parse(end));
};

const BUSY_MS = 30_000;
const vehicleIds = fleet.map((v) => v.id);
type Busy = Record<VehicleId, { start: string; end: string }[]>;
type BusyResult = { ok: true; busy: Busy } | Failure;
const recent = new Map<string, { until: number; result: Promise<BusyResult> }>();
/** L'agenda vient de changer : les heures gardées ont vieilli. */
export const forgetBusy = () => recent.clear();

/**
 * Plages occupées de tous les véhicules. La réponse sert 30 secondes à tous les
 * visiteurs : Google met une à trois secondes à répondre, et compte les appels.
 * Un échec n'est pas gardé.
 */
export function fetchBusy(range: { start: Date; end: Date }): Promise<BusyResult> {
  const now = Date.now();
  const key = `${range.start.getTime()}-${range.end.getTime()}`;
  const kept = recent.get(key);
  if (kept && kept.until > now) return kept.result;
  for (const [k, v] of recent) if (v.until <= now) recent.delete(k);
  const result = readBusy(range);
  recent.set(key, { until: now + BUSY_MS, result });
  void result.then((r) => {
    if (!r.ok && recent.get(key)?.result === result) recent.delete(key);
  });
  return result;
}

async function readBusy(range: { start: Date; end: Date }): Promise<BusyResult> {
  const result = await call<{ busy: Busy }>(
    "busy",
    { from: range.start.toISOString(), to: range.end.toISOString() },
    ({ busy }) => typeof busy === "object" && busy !== null && vehicleIds.every((id) => {
      const list = (busy as Record<string, unknown>)[id];
      return Array.isArray(list) && list.every(isRange);
    }),
  );
  if (!result.ok) return result;
  // On ne recopie que les heures : rien d'autre ne peut sortir vers le navigateur.
  const hours = (id: VehicleId) => result.busy[id].map(({ start, end }) => ({ start, end }));
  return { ok: true, busy: Object.fromEntries(vehicleIds.map((id) => [id, hours(id)])) as Busy };
}

/**
 * Inscrit la demande dans l'agenda. Renvoyer la même demande ne crée pas de doublon.
 * `emails: false` : le site envoie lui-même les e-mails, le script n'en envoie aucun.
 */
export async function bookTrip(details: BookingDetails, reference: string, { emails }: { emails: boolean }) {
  const result = await call<{
    reference: string;
    /** Elle remplace une demande envoyée plus tôt */
    corrected?: boolean;
    /** Combien de fois elle a été corrigée */
    version?: number;
    emailSent?: boolean;
  }>(
    "book",
    { ...details, reference, empreinte: fingerprint(details), emails },
    (d) => typeof d.reference === "string",
  );
  forgetBusy();
  return result;
}

export type EventStatus = "attente" | "confirme" | "refuse" | "annule";
const statuses: readonly unknown[] = ["attente", "confirme", "refuse", "annule"] satisfies EventStatus[];
export type EventState = {
  statut: EventStatus;
  /** Empreinte de la dernière version de la demande */
  empreinte: string;
  /** Heures de l'agenda, où l'entreprise a pu déplacer le trajet */
  trajets: { sens: "aller" | "retour"; debut: string }[];
};

/** Lit l'état d'une demande dans l'agenda. */
export async function readEvent(reference: string, timeoutMs = 8_000): Promise<EventState | null> {
  const result = await call<{ statut: EventStatus; empreinte?: unknown; trajets?: unknown }>(
    "statut", { reference }, (d) => statuses.includes(d.statut), timeoutMs,
  );
  if (!result.ok) return null;
  const legs: unknown[] = Array.isArray(result.trajets) ? result.trajets : [];
  return {
    statut: result.statut,
    empreinte: typeof result.empreinte === "string" ? result.empreinte : "",
    trajets: legs.filter((l): l is EventState["trajets"][number] => {
      const { sens, debut } = (l ?? {}) as Record<string, unknown>;
      return (sens === "aller" || sens === "retour") && typeof debut === "string" && !isNaN(Date.parse(debut));
    }),
  };
}

/** Inscrit une réponse dans l'agenda : titre, couleur, et créneau rendu après un refus ou une annulation. */
export async function writeEvent(reference: string, statut: Exclude<EventStatus, "attente">): Promise<boolean> {
  const result = await call<{ statut: EventStatus }>("statut", { reference, statut }, (d) => d.statut === statut, 8_000);
  forgetBusy();
  return result.ok;
}

export function sendContact(
  { nom, email, telephone, message }: Pick<ContactInput, "nom" | "email" | "telephone" | "message">,
  timeoutMs?: number,
) {
  return call<{ emailSent: true }>("contact", { nom, email, telephone, message }, (d) => d.emailSent === true, timeoutMs);
}
