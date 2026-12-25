import "server-only";
import { site } from "@/lib/site";
import type { Email } from "./types";

/**
 * Envoi par Resend (https://resend.com/docs), sans bibliothèque.
 * Marche à suivre pour relier le compte : docs/CONFIGURATION-MAILS.md
 */

const API = "https://api.resend.com";
const ATTEMPT_MS = 10_000;
const DEFAULT_FROM = `${site.name} <reservation@blackalpstransport.com>`;

export type SendError =
  | "not_configured"
  /** Cette clé d'envoi a déjà servi, avec un autre contenu : l'e-mail est déjà parti. */
  | "already_sent"
  /** Clé limitée à l'envoi : elle ne peut rien annuler. */
  | "restricted"
  | "quota"
  | "timeout"
  | "network"
  | "refused"
  | "unavailable";
export type SendResult = { ok: true; id: string } | { ok: false; error: SendError };

export type Message = {
  to: string;
  replyTo: string;
  email: Email;
  attachments?: { filename: string; content: string }[];
  /** Envoi différé, dans les 30 jours */
  scheduledAt?: Date;
};
type Options = {
  /** Même clé, même e-mail : Resend n'envoie qu'une fois en 24 heures. */
  key: string;
  /** Ce qui est écrit dans les journaux à la place du contenu. */
  label: string;
  /** Temps accordé en tout, seconde tentative comprise. */
  budgetMs?: number;
};

export const companyAddress = () => process.env.RESEND_TO?.trim() || site.email;
const apiKey = () => process.env.RESEND_API_KEY?.trim() || null;
export const isEmailConfigured = () => apiKey() !== null;

/** Adresse de l'API ; un faux serveur local peut la remplacer pendant les essais, jamais en production. */
function apiUrl(): string {
  const override = process.env.RESEND_API_URL;
  if (!override || process.env.NODE_ENV === "production") return API;
  try {
    const url = new URL(override);
    if (["localhost", "127.0.0.1"].includes(url.hostname)) return url.origin;
  } catch {}
  return API;
}

type Reply = { ok: true; data: Record<string, unknown> } | { ok: false; error: SendError; status?: number };

/** Une seule seconde tentative, pour ce qui peut s'arranger tout seul. Rien de l'e-mail n'est écrit dans les journaux. */
async function request(path: string, init: { method: string; body?: string; key?: string }, label: string, budgetMs: number): Promise<Reply> {
  const secret = apiKey();
  if (!secret) return { ok: false, error: "not_configured" };
  const deadline = Date.now() + budgetMs;

  let failure: { error: SendError; detail: string; status?: number } = { error: "timeout", detail: "" };
  for (let attempt = 0; attempt < 2; attempt++) {
    const left = deadline - Date.now();
    if (left < 500) break;
    let wait = 500;
    let retry = true;
    try {
      const response = await fetch(`${apiUrl()}${path}`, {
        method: init.method,
        headers: {
          Authorization: `Bearer ${secret}`,
          "User-Agent": "blackalpstransport-site",
          ...(init.body !== undefined && { "Content-Type": "application/json" }),
          ...(init.key && { "Idempotency-Key": init.key }),
        },
        body: init.body,
        redirect: "error",
        cache: "no-store",
        signal: AbortSignal.timeout(Math.min(ATTEMPT_MS, left)),
      });
      const data = (await response.json().catch(() => null)) as Record<string, unknown> | null;
      if (response.ok && data) return { ok: true, data };

      const name = typeof data?.name === "string" && /^[a-z_]{1,60}$/.test(data.name) ? data.name : "inconnu";
      const status = response.status;
      const busy = name === "concurrent_idempotent_requests";
      const quota = /_quota_exceeded$/.test(name);
      retry = !quota && (status === 429 || status >= 500 || busy);
      wait = Math.min(2_000, Math.max(500, (Number(response.headers.get("retry-after")) || 0) * 1000));
      failure = {
        error:
          name === "invalid_idempotent_request" ? "already_sent"
          : name === "restricted_api_key" ? "restricted"
          : quota ? "quota"
          : retry ? "unavailable"
          : "refused",
        detail: `HTTP ${status} ${name}`,
        status,
      };
    } catch (error) {
      const name = error instanceof Error ? error.name : "";
      failure = name === "TimeoutError" || name === "AbortError"
        ? { error: "timeout", detail: "pas de réponse dans le délai" }
        : { error: "network", detail: "connexion impossible" };
    }
    if (!retry) break;
    if (attempt === 0) await new Promise((resolve) => setTimeout(resolve, wait));
  }
  if (failure.error !== "already_sent") console.error(`[e-mails] ${label} : ${failure.detail}`);
  return { ok: false, error: failure.error, status: failure.status };
}

/** Envoie un e-mail, tout de suite ou plus tard. */
export async function sendEmail(m: Message, { key, label, budgetMs = 2 * ATTEMPT_MS + 1_000 }: Options): Promise<SendResult> {
  const body = JSON.stringify({
    from: process.env.RESEND_FROM?.trim() || DEFAULT_FROM,
    to: [m.to],
    reply_to: m.replyTo,
    subject: m.email.subject.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").trim(),
    html: m.email.html,
    text: m.email.text,
    ...(m.attachments && { attachments: m.attachments }),
    ...(m.scheduledAt && { scheduled_at: m.scheduledAt.toISOString() }),
  });
  const reply = await request("/emails", { method: "POST", body, key }, label, budgetMs);
  if (!reply.ok) return { ok: false, error: reply.error };
  if (typeof reply.data.id === "string" && reply.data.id) return { ok: true, id: reply.data.id };
  console.error(`[e-mails] ${label} : réponse incomplète`);
  return { ok: false, error: "unavailable" };
}

/** Annule un e-mail programmé. Un e-mail déjà annulé compte comme une réussite. */
export async function cancelEmail(id: string): Promise<SendResult> {
  const path = `/emails/${encodeURIComponent(id)}`;
  const budget = ATTEMPT_MS;
  const reply = await request(`${path}/cancel`, { method: "POST" }, "annulation d’un rappel", budget);
  if (reply.ok) return { ok: true, id };
  if (reply.error === "restricted") {
    console.error("[e-mails] La clé Resend ne permet que l’envoi : il faut une clé « Full access » pour annuler un rappel.");
  } else if (reply.error === "refused" && reply.status !== 401 && reply.status !== 403) {
    const email = await request(path, { method: "GET" }, "état d’un rappel", budget);
    if (email.ok && /^cancell?ed$/.test(String(email.data.last_event))) return { ok: true, id };
  }
  return { ok: false, error: reply.error };
}
