import { z } from "zod";
import { isRateLimited, isSameOrigin, json, readJson } from "@/lib/booking/http";
import { answerRequest, readRequest } from "@/lib/email/answer";
import { isEmailConfigured } from "@/lib/email/resend";
import { openToken } from "@/lib/email/token";
import type { RequestResponse } from "@/lib/email/types";

/**
 * Réponse de l'entreprise à une demande, depuis la page /demande.
 * POST seulement : les antivirus et les messageries ouvrent les liens reçus,
 * une simple visite ne doit donc rien confirmer.
 */
export const maxDuration = 60;

const schema = z.object({
  jeton: z.string().max(12_000),
  action: z.enum(["lire", "confirmer", "refuser", "annuler"]),
  // Texte libre, sans caractères de contrôle autres que le retour à la ligne.
  note: z.string().overwrite((s) => s.replace(/\r\n?/g, "\n").replace(/[^\P{Cc}\n]/gu, " ").trim()).max(1000).default(""),
  vu: z.array(z.iso.datetime()).max(2).optional(),
});

type Refusal = Extract<RequestResponse, { ok: false }>;
const reply = (body: RequestResponse, status = 200) => json(body, status);
const refuse = (status: number, code: Refusal["code"], message: string) => reply({ ok: false, code, message }, status);

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return refuse(403, "error", "Cette réponse doit être envoyée depuis notre site.");
  const body = await readJson(request);
  if (!body.ok) return refuse(body.status, "invalid", "La réponse n’a pas pu être lue. Rechargez la page.");
  if (isRateLimited(request, "demande", 40, 10 * 60_000))
    return refuse(429, "rate_limited", "Trop d’essais à la suite. Réessayez dans dix minutes.");
  if (!isEmailConfigured()) return refuse(503, "not_configured", "L’envoi d’e-mails n’est pas activé sur le site.");

  const parsed = schema.safeParse(body.data);
  if (!parsed.success) {
    const note = parsed.error.issues.every((i) => i.path[0] === "note");
    return refuse(400, "invalid", note ? "Votre message est trop long\u00A0: 1000\u00A0signes au maximum." : "Ce lien n’est pas valable.");
  }
  const { jeton, action, note, vu } = parsed.data;
  const opened = openToken(jeton);
  if (!opened.ok) {
    if (opened.code === "expired") return refuse(410, "expired", "Ce lien a expiré\u00A0: le trajet est passé.");
    return refuse(400, "invalid", "Ce lien n’est pas valable. Ouvrez de nouveau celui de l’e-mail.");
  }

  const { token } = opened;
  if (action === "lire") return reply(await readRequest(token));

  const outcome = await answerRequest(request, token, action, note, vu);
  if (outcome.ok) return reply(outcome);
  switch (outcome.reason) {
    case "answered":
      return refuse(409, "error", "Vous avez déjà répondu à cette demande\u00A0: le client n’a pas reçu de second e-mail. Pour changer votre réponse, appelez-le ou écrivez-lui.");
    case "wrong_link":
      return refuse(409, "error", "Pour annuler ce trajet, ouvrez le lien de l’e-mail reçu après votre confirmation.");
    case "corrected":
      return refuse(409, "corrected", "Le client a corrigé cette demande depuis. Ouvrez le dernier e-mail reçu pour lui répondre.");
    case "past":
      return refuse(410, "expired", "Ce trajet est déjà passé\u00A0: le client n’a pas été prévenu.");
    case "not_sent":
      return refuse(502, "error", "L’e-mail au client n’est pas parti. Réessayez, ou prévenez le client vous-même.");
  }
}
