import { z } from "zod";
import type { VehicleId } from "@/lib/fleet";

/** Réglages de la réservation en ligne, à un seul endroit. */
export const bookingConfig = {
  timeZone: "Europe/Zurich",
  /** Délai minimal avant le départ ; en dessous, le site invite à appeler. */
  minNoticeHours: 12,
  /** Horizon de réservation. */
  maxDaysAhead: 365,
  /** Pas des heures proposées, en minutes. */
  stepMinutes: 15,
  /** Durée bloquée dans l'agenda quand le temps de route est inconnu. */
  defaultMinutes: 120,
} as const;

export const tripTypes = ["aller-simple", "aller-retour", "mise-a-disposition"] as const;
export type TripType = (typeof tripTypes)[number];

const vehicleIds = ["classe-s", "classe-v", "sprinter", "pmr"] as const satisfies readonly VehicleId[];

const text = (max: number) => z.string().trim().max(max);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choisissez une date.");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choisissez une heure.");

/** Corps de POST /api/reservation, partagé entre le formulaire et le serveur. */
export const bookingSchema = z
  .object({
    type: z.enum(tripTypes),
    depart: text(160).min(2, "Indiquez le lieu de départ."),
    arrivee: text(160),
    date,
    heure: time,
    /** Aller-retour seulement */
    retourDate: date.optional(),
    retourHeure: time.optional(),
    /** Mise à disposition seulement : nombre d'heures */
    dureeHeures: z.number().int().min(2).max(14).optional(),
    vehicule: z.enum(vehicleIds),
    passagers: z.number().int().min(1, "Indiquez le nombre de passagers.").max(16, "Au-delà de 16 personnes, appelez-nous."),
    fauteuils: z.number().int().min(0).max(4).default(0),
    bagages: text(120).default(""),
    vol: text(20).default(""),
    nom: text(100).min(2, "Indiquez votre nom."),
    email: z.email("Vérifiez l’adresse e-mail.").max(160),
    telephone: z.string().trim().regex(/^\+?[\d\s().\/-]{8,24}$/, "Vérifiez le numéro de téléphone."),
    message: text(1000).default(""),
    /** Champ piège : doit rester vide */
    site: z.string().max(200).default(""),
  })
  .superRefine((v, ctx) => {
    if (v.type !== "mise-a-disposition" && v.arrivee.length < 2)
      ctx.addIssue({ code: "custom", path: ["arrivee"], message: "Indiquez le lieu d’arrivée." });
    if (v.type === "aller-retour" && (!v.retourDate || !v.retourHeure))
      ctx.addIssue({ code: "custom", path: ["retourDate"], message: "Indiquez la date et l’heure du retour." });
    if (v.type === "mise-a-disposition" && !v.dureeHeures)
      ctx.addIssue({ code: "custom", path: ["dureeHeures"], message: "Indiquez la durée souhaitée." });
  });

export type BookingInput = z.input<typeof bookingSchema>;
export type Booking = z.output<typeof bookingSchema>;

/** Réponse de POST /api/reservation */
export type BookingResponse =
  | { ok: true; reference: string }
  | {
      ok: false;
      /** not_configured : l'agenda n'est pas encore relié, proposer WhatsApp et téléphone. */
      code: "invalid" | "too_soon" | "unavailable" | "not_configured" | "rate_limited" | "error";
      message: string;
      fields?: Record<string, string>;
    };

/**
 * GET /api/disponibilites?mois=YYYY-MM&vehicule=<id>
 * Plages occupées uniquement (aucun détail client), en ISO UTC.
 */
export type AvailabilityResponse =
  | { ok: true; configured: true; busy: { start: string; end: string }[] }
  | { ok: true; configured: false; busy: [] }
  | { ok: false; code: "invalid" | "error"; message: string };

/** Corps de POST /api/contact ; même forme de réponse que BookingResponse, sans référence. */
export const contactSchema = z.object({
  nom: text(100).min(2, "Indiquez votre nom."),
  email: z.email("Vérifiez l’adresse e-mail.").max(160),
  telephone: z.string().trim().regex(/^\+?[\d\s().\/-]{8,24}$/, "Vérifiez le numéro de téléphone."),
  message: text(2000).min(5, "Écrivez votre message."),
  site: z.string().max(200).default(""),
});
export type ContactInput = z.input<typeof contactSchema>;
export type ContactResponse =
  | { ok: true }
  | { ok: false; code: "invalid" | "not_configured" | "rate_limited" | "error"; message: string; fields?: Record<string, string> };
