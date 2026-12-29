import * as z from "zod/mini";
import type { VehicleId } from "@/lib/fleet";
import { langs } from "@/lib/i18n";
import { cleanPasted, normalize, wholeCharacters } from "./clean";
import { tripTypes } from "./config";
import { hasEnoughDigits } from "./phone";

export { bookingConfig, tripTypes, type TripType } from "./config";

// Sans cela, zod essaie de compiler ses schémas avec `new Function`, que la politique de sécurité du site refuse.
z.config({ jitless: true });

const vehicleIds = ["classe-s", "classe-v", "sprinter", "pmr"] as const satisfies readonly VehicleId[];

const text = (max: number, min = 0, message?: string) => z.string().check(z.overwrite(wholeCharacters), z.trim(), z.maxLength(max), z.minLength(min, message));
const date = z.string().check(z.regex(/^\d{4}-\d{2}-\d{2}$/, "Choisissez une date."));
const time = z.string().check(z.regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Choisissez une heure."));

const email = z.pipe(z.string().check(z.overwrite(cleanPasted), z.minLength(1, "Indiquez votre adresse e-mail.")), z.email("Vérifiez l’adresse e-mail.").check(z.maxLength(160)));
const telephone = z.string().check(
  z.overwrite(cleanPasted),
  z.minLength(1, "Indiquez votre numéro de téléphone."),
  z.regex(/^\+?[\d\s().\/-]{8,24}$/, "Vérifiez le numéro de téléphone."),
  z.refine(hasEnoughDigits, "Il manque des chiffres au numéro de téléphone."),
);
/** La langue de la page : celle des e-mails que le client recevra. */
const langue = z._default(z.enum(langs), "fr");
/**
 * Champ piège, qui doit rester vide. Son nom ne ressemble à rien de connu :
 * « site » était parfois rempli par les gestionnaires de mots de passe.
 */
const trap = z._default(z.string().check(z.maxLength(200)), "");

/** Corps de POST /api/reservation, partagé entre le formulaire et le serveur. */
export const bookingSchema = z
  .object({
    type: z.enum(tripTypes),
    depart: text(160, 2, "Indiquez le lieu de départ."),
    arrivee: text(160),
    date,
    heure: time,
    /** Aller-retour seulement */
    retourDate: z.optional(date),
    retourHeure: z.optional(time),
    /** Mise à disposition seulement : nombre d'heures */
    dureeHeures: z.optional(z.int().check(z.minimum(2), z.maximum(14))),
    vehicule: z.enum(vehicleIds),
    passagers: z.int().check(z.minimum(1, "Indiquez le nombre de passagers."), z.maximum(16, "Au-delà de 16\u00A0passagers, appelez-nous.")),
    fauteuils: z._default(z.int().check(z.minimum(0), z.maximum(4)), 0),
    bagages: z._default(text(120), ""),
    vol: z._default(text(40), ""),
    /** Aller-retour seulement ; `vol` est alors celui de l'aller */
    volRetour: z._default(text(40), ""),
    nom: text(100, 2, "Indiquez votre nom."),
    email,
    telephone,
    /** 1000 signes pour le client, et la place de la ligne « Panneau » que le formulaire met en tête. */
    message: z._default(text(1300), ""),
    ba_controle: trap,
    langue,
  })
  .check((ctx) => {
    const v = ctx.value;
    const add = (path: string, message: string) => ctx.issues.push({ code: "custom", path: [path], message, input: v });
    if (v.type !== "mise-a-disposition" && v.arrivee.length < 2) add("arrivee", "Indiquez le lieu d’arrivée.");
    else if (v.type !== "mise-a-disposition" && normalize(v.arrivee) === normalize(v.depart))
      add("arrivee", "Le départ et l’arrivée sont au même endroit.");
    if (v.type === "aller-retour" && (!v.retourDate || !v.retourHeure)) add("retourDate", "Indiquez la date et l’heure du retour.");
    if (v.type === "mise-a-disposition" && !v.dureeHeures) add("dureeHeures", "Indiquez la durée souhaitée.");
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
  nom: text(100, 2, "Indiquez votre nom."),
  email,
  telephone,
  message: text(2000, 5, "Écrivez votre message."),
  ba_controle: trap,
  langue,
});
/** Corps de POST /api/avis ; même forme de réponse que le contact. La note n'a aucun effet sur la suite : tous les avis arrivent pareil. */
export const reviewSchema = z.object({
  note: z.int("Choisissez une note.").check(z.minimum(1, "Choisissez une note."), z.maximum(5, "Choisissez une note.")),
  avis: text(1000, 5, "Écrivez quelques mots sur votre trajet."),
  nom: text(100, 2, "Indiquez votre nom."),
  email,
  trajet: z._default(text(120), ""),
  /** Du lien reçu après le trajet : l'entreprise retrouve la réservation */
  reference: z._default(z.string().check(z.regex(/^(BA-[A-Z0-9]{4,10})?$/)), ""),
  ba_controle: trap,
  langue,
});
export type ReviewInput = z.input<typeof reviewSchema>;
export type ContactInput = z.input<typeof contactSchema>;
export type ContactResponse =
  | { ok: true }
  | { ok: false; code: "invalid" | "not_configured" | "rate_limited" | "error"; message: string; fields?: Record<string, string> };
