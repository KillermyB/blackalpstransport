import "server-only";
import { createHash } from "node:crypto";
import { vehicleById, type VehicleId } from "@/lib/fleet";
import type { Leg } from "./time";
import type { Booking, ContactInput } from "./types";

/**
 * Client de l'application Google Apps Script installée dans le compte Gmail de
 * l'entreprise (integrations/google-apps-script/Code.gs).
 */

const TIMEOUT_MS = 20_000;

type Failure = {
  ok: false;
  error:
    | "not_configured"
    | "timeout"
    | "network"
    /** Page HTML de Google : mauvais accès de déploiement, erreur du script ou quota atteint. */
    | "bad_response"
    /** Refus du script : unauthorized, not_installed, conflict, locked, invalid, error */
    | "conflict"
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
      signal: AbortSignal.timeout(TIMEOUT_MS),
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
  const known = ["unauthorized", "not_installed", "locked", "invalid", "error"].find((e) => e === error);
  return fail("refused", `refus du script (${known ?? "inconnu"})`);
}

const isRange = (r: unknown): r is { start: string; end: string } => {
  const { start, end } = (r ?? {}) as Record<string, unknown>;
  return typeof start === "string" && typeof end === "string" && !isNaN(Date.parse(start)) && !isNaN(Date.parse(end));
};

/** Plages occupées pour un véhicule. */
export async function fetchBusy(range: { start: Date; end: Date }, vehicule: VehicleId) {
  const result = await call<{ busy: { start: string; end: string }[] }>(
    "busy",
    { from: range.start.toISOString(), to: range.end.toISOString(), vehicule },
    (d) => Array.isArray(d.busy) && d.busy.every(isRange),
  );
  if (!result.ok) return result;
  // On ne recopie que les heures : rien d'autre ne peut sortir vers le navigateur.
  return { ok: true as const, busy: result.busy.map(({ start, end }) => ({ start, end })) };
}

/** Inscrit la demande dans l'agenda. Renvoyer la même demande ne crée pas de doublon. */
export function bookTrip(booking: Booking, legs: Leg[], reference: string) {
  const details = {
    type: booking.type,
    vehicule: booking.vehicule,
    vehiculeNom: vehicleById(booking.vehicule).name.replace(/^Mercedes /, ""),
    passagers: booking.passagers,
    fauteuils: booking.fauteuils,
    bagages: booking.bagages,
    vol: booking.vol,
    nom: booking.nom,
    email: booking.email,
    telephone: booking.telephone,
    message: booking.message,
    trajets: legs.map((l) => ({
      sens: l.sens,
      debut: l.start.toISOString(),
      fin: l.end.toISOString(),
      depart: l.depart,
      arrivee: l.arrivee,
      avant: l.before,
      apres: l.after,
    })),
  };
  // Même demande renvoyée après une coupure : le script la reconnaît à cette empreinte.
  const empreinte = createHash("sha256").update(JSON.stringify(details)).digest("hex");
  return call<{ reference: string; emailSent?: boolean }>(
    "book",
    { ...details, reference, empreinte },
    (d) => typeof d.reference === "string",
  );
}

export function sendContact(contact: ContactInput) {
  const { nom, email, telephone, message } = contact;
  return call<{ emailSent: true }>("contact", { nom, email, telephone, message }, (d) => d.emailSent === true);
}
