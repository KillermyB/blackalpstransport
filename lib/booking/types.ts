import { z } from "zod";
import type { VehicleId } from "@/lib/fleet";
import { cleanPasted, wholeCharacters } from "./clean";
import { tripTypes } from "./config";

export { bookingConfig, tripTypes, type TripType } from "./config";

// Sans cela, zod essaie de compiler ses schémas avec `new Function`, que la politique de sécurité du site refuse.
z.config({ jitless: true });

const vehicleIds = ["classe-s", "classe-v", "sprinter", "pmr"] as const satisfies readonly VehicleId[];

const text = (max: number) => z.string().overwrite(wholeCharacters).trim().max(max);
const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Choisissez une date.");
const time = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choisissez une heure.");

const email = z.string().overwrite(cleanPasted).pipe(z.email("Vérifiez l’adresse e-mail.").max(160));
const telephone = z.string().overwrite(cleanPasted).regex(/^\+?[\d\s().\/-]{8,24}$/, "Vérifiez le numéro de téléphone.");
/**
 * Champ piège, qui doit rester vide. Son nom ne ressemble à rien de connu :
 * « site » était parfois rempli par les gestionnaires de mots de passe.
 */
const trap = z.string().max(200).default("");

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
    email,
    telephone,
    message: text(1000).default(""),
    ba_controle: trap,
  })
  .superRefine((v, ctx) => {
    if (v.type !== "mise-a-disposition" && v.arrivee.length < 2)
      ctx.addIssue({ code: "custom", path: ["arrivee"], message: "Indiquez le lieu d’arrivée." });
    else if (v.type !== "mise-a-disposition" && v.arrivee.toLocaleLowerCase("fr") === v.depart.toLocaleLowerCase("fr"))
      ctx.addIssue({ code: "custom", path: ["arrivee"], message: "Le départ et l’arrivée sont au même endroit." });
    if (v.type === "aller-retour" && (!v.retourDate || !v.retourHeure))
      ctx.addIssue({ code: "custom", path: ["retourDate"], message: "Indiquez la date et l’heure du retour." });
    if (v.type === "mise-a-disposition" && !v.dureeHeures)
      ctx.addIssue({ code: "custom", path: ["dureeHeures"], message: "Indiquez la durée souhaitée." });
  });

export type BookingInput = z.input<typeof bookingSchema>;
export type Booking = z.output<typeof bookingSchema>;

/** Réponse de POST /api/reservation */
export type BookingResponse =
  | {
      ok: true;
      reference: string;
      /** La copie pour le client est-elle partie ? */
      emailSent: boolean;
    }
  | {
      ok: false;
      /** not_configured : ni l'agenda ni les e-mails ne sont reliés, proposer WhatsApp et téléphone. */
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
  email,
  telephone,
  message: text(2000).min(5, "Écrivez votre message."),
  ba_controle: trap,
});
export type ContactInput = z.input<typeof contactSchema>;
export type ContactResponse =
  | { ok: true }
  | { ok: false; code: "invalid" | "not_configured" | "rate_limited" | "error"; message: string; fields?: Record<string, string> };
