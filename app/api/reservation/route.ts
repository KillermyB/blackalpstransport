import { bookingDetails, fingerprint, stableReference, toTripMail } from "@/lib/booking/details";
import { bookTrip, isConfigured as isCalendarConfigured } from "@/lib/booking/google";
import { DAY_MS, isRateLimited, isSameOrigin, isTrapped, json, readJson } from "@/lib/booking/http";
import { checkCapacity, issuesToFields } from "@/lib/booking/rules";
import { createReference, planTrip } from "@/lib/booking/time";
import { bookingConfig, bookingSchema, type BookingResponse } from "@/lib/booking/types";
import { notifyBooking } from "@/lib/email/notify";
import { isEmailConfigured } from "@/lib/email/resend";
import { site } from "@/lib/site";

/** L'agenda, puis deux e-mails, chacun avec sa seconde tentative. */
export const maxDuration = 60;

const reply = (body: BookingResponse, status: number) => json(body, status);
const invalid = (fields: Record<string, string>) =>
  reply({ ok: false, code: "invalid", message: "Vérifiez les champs indiqués.", fields }, 400);

export async function POST(request: Request): Promise<Response> {
  if (!isSameOrigin(request))
    return reply({ ok: false, code: "error", message: "Cette demande doit être envoyée depuis notre site." }, 403);

  const body = await readJson(request);
  if (!body.ok)
    return reply({ ok: false, code: "invalid", message: "La demande n’a pas pu être lue. Rechargez la page." }, body.status);
  if (isTrapped(body.data)) {
    // Un faux succès ferait perdre une vraie demande, remplie par un gestionnaire de mots de passe.
    console.warn("[reservation] champ piège rempli, demande refusée");
    return reply({ ok: false, code: "error", message: `Votre demande n’a pas pu être envoyée. Écrivez-nous sur WhatsApp ou appelez le ${site.phone}.` }, 400);
  }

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
        message: `Pour un départ dans moins de ${bookingConfig.minNoticeHours}\u00A0heures, appelez-nous au ${site.phone}.`,
        fields: plan.fields,
      },
      422,
    );
  }

  // Vingt par jour laissent travailler un hôtel, sans qu'une seule connexion puisse remplir l'agenda.
  if (isRateLimited(request, "reservation", 6, 10 * 60_000) || isRateLimited(request, "reservation-jour", 20, DAY_MS))
    return reply({ ok: false, code: "rate_limited", message: `Trop de demandes à la suite. Réessayez plus tard ou appelez le ${site.phone}.` }, 429);

  const agenda = isCalendarConfigured();
  const emails = isEmailConfigured();
  if (!agenda && !emails)
    return reply(
      { ok: false, code: "not_configured", message: "La réservation en ligne n’est pas encore ouverte. Écrivez-nous sur WhatsApp ou appelez-nous." },
      503,
    );

  const details = bookingDetails(booking, plan.legs);
  const print = fingerprint(details);
  const done = (reference: string, emailSent: boolean) => {
    if (!emailSent) console.warn("[reservation] copie au client non envoyée");
    return reply({ ok: true, reference, emailSent }, 200);
  };

  // Sans agenda, l'e-mail à l'entreprise est la seule trace de la demande : il doit partir.
  if (!agenda) {
    const reference = stableReference(details);
    const sent = await notifyBooking(request, toTripMail(details, reference), { print, agenda: false });
    if (sent.company) return done(reference, sent.client);
    return reply(
      { ok: false, code: "error", message: `Nous n’avons pas pu confirmer l’envoi. Vous pouvez renvoyer la même demande dans les dix minutes sans risque de doublon, ou appeler le ${site.phone}.` },
      502,
    );
  }

  // L'agenda d'abord : c'est lui qui voit les conflits. Ensuite, il fait foi même si un e-mail échoue.
  const result = await bookTrip(details, createReference(), { emails: !emails });
  if (result.ok) {
    if (!emails) return done(result.reference, result.emailSent === true);
    const sent = await notifyBooking(request, toTripMail(details, result.reference), { print, agenda: true, corrected: result.corrected === true, version: Number(result.version) || 0 });
    if (!sent.company) console.error("[reservation] demande inscrite dans l’agenda, mais aucun e-mail à l’entreprise");
    return done(result.reference, sent.client);
  }

  switch (result.error) {
    case "conflict": {
      const back = result.sens === "retour";
      // Sans dire que le conflit vient peut-être de sa propre demande : ce serait montrer l'agenda à qui connaît son adresse.
      const message = `Ce véhicule est déjà pris à l’heure ${back ? "du retour" : "du départ"}. Choisissez une autre heure ou un autre véhicule. Vous changez une demande déjà envoyée\u00A0? Appelez-nous au ${site.phone}.`;
      return reply({ ok: false, code: "unavailable", message, fields: { [back ? "retourHeure" : "heure"]: message } }, 409);
    }
    // Sans champ fautif, le formulaire montre le message et ajoute lui-même le numéro à appeler.
    case "confirmed":
      return reply({ ok: false, code: "invalid", message: "Ce trajet est déjà confirmé. Pour le changer, répondez à l’e-mail de confirmation." }, 409);
    case "too_many":
      return reply({ ok: false, code: "invalid", message: "Vous avez déjà cinq demandes en attente de notre réponse." }, 409);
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
