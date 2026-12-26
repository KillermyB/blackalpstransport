import { fetchBusy, isConfigured } from "@/lib/booking/google";
import { isRateLimited, json } from "@/lib/booking/http";
import { monthRange } from "@/lib/booking/time";
import { bookingConfig, type AvailabilityResponse } from "@/lib/booking/types";
import { fleet } from "@/lib/fleet";

export const maxDuration = 30;

/**
 * Réponse gardée 30 secondes par le CDN : elle ne contient que des heures,
 * identiques pour tous les visiteurs, et Apps Script met une à trois secondes à
 * répondre. Un créneau pris entre-temps est de toute façon refusé à l'envoi,
 * où l'agenda est relu sous verrou. Le navigateur, lui, redemande à chaque fois.
 */
const SHARED_CACHE = "public, max-age=0, s-maxage=30";

/**
 * Une course peut commencer un mois et finir le suivant, et son trajet à vide
 * débuter la veille : sans ce débord, le formulaire proposerait des heures que
 * l'agenda refuse à l'envoi.
 */
const SPILL_MS = 86_400_000;

const reply = (body: AvailabilityResponse, status = 200, cache?: string) => json(body, status, cache);

export async function GET(request: Request): Promise<Response> {
  const params = new URL(request.url).searchParams;
  const range = monthRange(params.get("mois") ?? "");
  const vehicle = fleet.find((v) => v.id === params.get("vehicule"));
  // Chaque adresse différente contourne le CDN : seules celles du formulaire sont servies.
  const known = [...params].every(([name, value]) => name === "mois" || name === "vehicule" || (name === "relire" && /^\d{1,3}$/.test(value)));
  if (!range || !vehicle || !known) return reply({ ok: false, code: "invalid", message: "Mois ou véhicule non reconnu." }, 400);

  if (!isConfigured()) return reply({ ok: true, configured: false, busy: [] });

  // Hors de la période réservable, inutile d'interroger l'agenda.
  const now = Date.now();
  if (range.end.getTime() <= now || range.start.getTime() > now + bookingConfig.maxDaysAhead * 86_400_000)
    return reply({ ok: true, configured: true, busy: [] });

  if (isRateLimited(request, "disponibilites", 60, 60_000))
    return reply({ ok: false, code: "error", message: "Trop de demandes. Patientez une minute." }, 429);

  const result = await fetchBusy({ start: new Date(range.start.getTime() - SPILL_MS), end: new Date(range.end.getTime() + SPILL_MS) });
  if (!result.ok) return reply({ ok: false, code: "error", message: "Les disponibilités n’ont pas pu être chargées." }, 502);
  return reply({ ok: true, configured: true, busy: result.busy[vehicle.id] }, 200, SHARED_CACHE);
}
