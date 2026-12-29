import { isConfigured as isCalendarConfigured } from "@/lib/booking/google";
import { DAY_MS, isRateLimited, isSameOrigin, isTrapped, json, readJson } from "@/lib/booking/http";
import { issuesToFields } from "@/lib/booking/rules";
import { reviewSchema, type ContactResponse } from "@/lib/booking/types";
import { notifyReview } from "@/lib/email/notify";
import { isEmailConfigured } from "@/lib/email/resend";
import { site } from "@/lib/site";

export const maxDuration = 60;

const reply = (body: ContactResponse, status: number) => json(body, status);
const line = (s: string) => s.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").trim();

/** Un avis part à l'entreprise, qui le fait paraître : rien ne s'affiche tout seul sur le site. */
export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request)) return reply({ ok: false, code: "error", message: "Cet avis doit être envoyé depuis notre site." }, 403);

  const body = await readJson(request);
  if (!body.ok) return reply({ ok: false, code: "invalid", message: "L’avis n’a pas pu être lu. Rechargez la page." }, body.status);
  const unsent = `Votre avis n’a pas pu être envoyé. Écrivez-nous à ${site.email} ou sur WhatsApp.`;
  if (isTrapped(body.data)) {
    console.warn("[avis] champ piège rempli, avis refusé");
    return reply({ ok: false, code: "error", message: unsent }, 400);
  }

  const parsed = reviewSchema.safeParse(body.data);
  if (!parsed.success)
    return reply({ ok: false, code: "invalid", message: "Vérifiez les champs indiqués.", fields: issuesToFields(parsed.error.issues) }, 400);

  if (isRateLimited(request, "avis", 3, 10 * 60_000) || isRateLimited(request, "avis-jour", 10, DAY_MS))
    return reply({ ok: false, code: "rate_limited", message: "Trop d’avis à la suite. Réessayez plus tard." }, 429);
  if (!isEmailConfigured() && !isCalendarConfigured()) return reply({ ok: false, code: "not_configured", message: unsent }, 503);

  const { note, avis, nom, email, trajet, reference, langue } = parsed.data;
  const sent = await notifyReview({ note, avis, nom: line(nom), email, trajet: line(trajet), reference, ...(langue === "en" && { langue }) });
  return sent ? reply({ ok: true }, 200) : reply({ ok: false, code: "error", message: unsent }, 502);
}
