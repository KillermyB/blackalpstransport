import { sendContact } from "@/lib/booking/google";
import { isRateLimited, isSameOrigin, isTrapped, json, readJson } from "@/lib/booking/http";
import { issuesToFields } from "@/lib/booking/rules";
import { contactSchema, type ContactResponse } from "@/lib/booking/types";
import { site } from "@/lib/site";

export const maxDuration = 30;

const reply = (body: ContactResponse, status: number) => json(body, status);

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request))
    return reply({ ok: false, code: "error", message: "Ce message doit être envoyé depuis notre site." }, 403);

  const body = await readJson(request);
  if (!body.ok)
    return reply({ ok: false, code: "invalid", message: "Le message n’a pas pu être lu. Rechargez la page." }, body.status);
  if (isTrapped(body.data)) return reply({ ok: true }, 200);

  const parsed = contactSchema.safeParse(body.data);
  if (!parsed.success)
    return reply(
      { ok: false, code: "invalid", message: "Vérifiez les champs indiqués.", fields: issuesToFields(parsed.error.issues) },
      400,
    );

  if (isRateLimited(request, "contact", 5, 10 * 60_000))
    return reply({ ok: false, code: "rate_limited", message: `Trop de messages à la suite. Réessayez dans dix minutes ou appelez le ${site.phone}.` }, 429);

  const result = await sendContact(parsed.data);
  if (result.ok) return reply({ ok: true }, 200);
  if (result.error === "not_configured")
    return reply(
      { ok: false, code: "not_configured", message: `Le formulaire n’est pas encore actif. Écrivez-nous à ${site.email} ou sur WhatsApp.` },
      503,
    );
  return reply(
    { ok: false, code: "error", message: `Nous n’avons pas pu confirmer l’envoi. Écrivez-nous à ${site.email} ou appelez le ${site.phone}.` },
    502,
  );
}
