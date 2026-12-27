import { isConfigured as isCalendarConfigured, sendContact } from "@/lib/booking/google";
import { DAY_MS, isRateLimited, isSameOrigin, isTrapped, json, readJson } from "@/lib/booking/http";
import { issuesToFields } from "@/lib/booking/rules";
import { contactSchema, type ContactResponse } from "@/lib/booking/types";
import { notifyContact } from "@/lib/email/notify";
import { isEmailConfigured } from "@/lib/email/resend";
import { site } from "@/lib/site";

export const maxDuration = 60;

const reply = (body: ContactResponse, status: number) => json(body, status);

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request))
    return reply({ ok: false, code: "error", message: "Ce message doit être envoyé depuis notre site." }, 403);

  const body = await readJson(request);
  if (!body.ok)
    return reply({ ok: false, code: "invalid", message: "Le message n’a pas pu être lu. Rechargez la page." }, body.status);
  if (isTrapped(body.data)) {
    console.warn("[contact] champ piège rempli, message refusé");
    return reply({ ok: false, code: "error", message: `Votre message n’a pas pu être envoyé. Écrivez-nous à ${site.email} ou sur WhatsApp.` }, 400);
  }

  const parsed = contactSchema.safeParse(body.data);
  if (!parsed.success)
    return reply(
      { ok: false, code: "invalid", message: "Vérifiez les champs indiqués.", fields: issuesToFields(parsed.error.issues) },
      400,
    );

  if (isRateLimited(request, "contact", 5, 10 * 60_000) || isRateLimited(request, "contact-jour", 20, DAY_MS))
    return reply({ ok: false, code: "rate_limited", message: `Trop de messages à la suite. Réessayez plus tard ou appelez le ${site.phone}.` }, 429);

  const emails = isEmailConfigured();
  if (!emails && !isCalendarConfigured())
    return reply(
      { ok: false, code: "not_configured", message: `Le formulaire n’est pas encore actif. Écrivez-nous à ${site.email} ou sur WhatsApp.` },
      503,
    );

  const { nom, email, telephone, message, langue } = parsed.data;
  const contact = { nom: nom.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").trim(), email, telephone, message, ...(langue === "en" && { langue }) };
  const sent = emails ? (await notifyContact(contact)).company : (await sendContact(contact)).ok;
  if (sent) return reply({ ok: true }, 200);
  return reply(
    { ok: false, code: "error", message: `Nous n’avons pas pu confirmer l’envoi. Écrivez-nous à ${site.email} ou appelez le ${site.phone}.` },
    502,
  );
}
