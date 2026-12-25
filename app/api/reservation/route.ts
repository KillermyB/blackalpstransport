import { bookTrip } from "@/lib/booking/google";
import { isRateLimited, isSameOrigin, isTrapped, json, readJson } from "@/lib/booking/http";
import { checkCapacity, issuesToFields } from "@/lib/booking/rules";
import { createReference, planTrip } from "@/lib/booking/time";
import { bookingConfig, bookingSchema, type BookingResponse } from "@/lib/booking/types";
import { site } from "@/lib/site";

export const maxDuration = 30;

const reply = (body: BookingResponse, status: number) => json(body, status);
const invalid = (fields: Record<string, string>) =>
  reply({ ok: false, code: "invalid", message: "Vérifiez les champs indiqués.", fields }, 400);

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request))
    return reply({ ok: false, code: "error", message: "Cette demande doit être envoyée depuis notre site." }, 403);

  const body = await readJson(request);
  if (!body.ok)
    return reply({ ok: false, code: "invalid", message: "La demande n’a pas pu être lue. Rechargez la page." }, body.status);
  if (isTrapped(body.data)) return reply({ ok: true, reference: createReference() }, 200);

  const parsed = bookingSchema.safeParse(body.data);
  if (!parsed.success) return invalid(issuesToFields(parsed.error.issues));
  const booking = parsed.data;

  const capacity = checkCapacity(booking);
  if (capacity) return invalid(capacity);

  const plan = planTrip(booking);
  if (!plan.ok) {
    if (plan.code === "invalid") return invalid(plan.fields);
    return reply(
      {
        ok: false,
        code: "too_soon",
        message: `Pour un départ dans moins de ${bookingConfig.minNoticeHours} heures, appelez-nous au ${site.phone}.`,
        fields: plan.fields,
      },
      422,
    );
  }

  if (isRateLimited(request, "reservation", 6, 10 * 60_000))
    return reply({ ok: false, code: "rate_limited", message: `Trop de demandes à la suite. Réessayez dans dix minutes ou appelez le ${site.phone}.` }, 429);

  const result = await bookTrip(booking, plan.legs, createReference());
  if (result.ok) return reply({ ok: true, reference: result.reference }, 200);

  switch (result.error) {
    case "not_configured":
      return reply(
        { ok: false, code: "not_configured", message: "La réservation en ligne n’est pas encore ouverte. Écrivez-nous sur WhatsApp ou appelez-nous." },
        503,
      );
    case "conflict": {
      const back = result.sens === "retour";
      const message = `Ce véhicule est déjà pris à l’heure ${back ? "du retour" : "du départ"}. Choisissez une autre heure ou un autre véhicule.`;
      return reply({ ok: false, code: "unavailable", message, fields: { [back ? "retourHeure" : "heure"]: message } }, 409);
    }
    case "timeout":
    case "network":
    case "bad_response":
      return reply(
        {
          ok: false,
          code: "error",
          message: `L’agenda n’a pas répondu. Vous pouvez renvoyer la même demande sans risque de doublon, ou appeler le ${site.phone}.`,
        },
        502,
      );
    default:
      return reply({ ok: false, code: "error", message: `Votre demande n’a pas pu être enregistrée. Appelez-nous au ${site.phone}.` }, 502);
  }
}
