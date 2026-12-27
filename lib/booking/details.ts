import "server-only";
import { createHash } from "node:crypto";
import { vehicleById } from "@/lib/fleet";
import type { TripMail } from "@/lib/email/types";
import { ALPHABET, type Leg } from "./time";
import type { Booking } from "./types";

const sha256 = (value: unknown) => createHash("sha256").update(JSON.stringify(value)).digest();

/** La demande telle que l'agenda et les e-mails la reçoivent. */
export function bookingDetails(booking: Booking, legs: Leg[]) {
  return {
    type: booking.type,
    vehicule: booking.vehicule,
    vehiculeNom: vehicleById(booking.vehicule).name.replace(/^Mercedes /, ""),
    passagers: booking.passagers,
    fauteuils: booking.fauteuils,
    bagages: booking.bagages,
    vol: booking.vol,
    ...(booking.type === "aller-retour" && booking.volRetour && { volRetour: booking.volRetour }),
    nom: booking.nom,
    email: booking.email,
    telephone: booking.telephone,
    message: booking.message,
    // Seulement en anglais : une demande en français garde l'empreinte qu'elle avait.
    ...(booking.langue === "en" && { langue: booking.langue }),
    trajets: legs.map((l) => ({
      sens: l.sens,
      debut: l.start.toISOString(),
      fin: l.end.toISOString(),
      depart: l.depart,
      arrivee: l.arrivee,
      avant: l.before,
      apres: l.after,
    })),
  };
}
export type BookingDetails = ReturnType<typeof bookingDetails>;

/** Même demande renvoyée après une coupure : elle porte la même empreinte. */
export const fingerprint = (details: object): string => sha256(details).toString("hex");

/**
 * Référence tirée du trajet lui-même, quand aucun agenda ne garde la première :
 * une demande renvoyée, même avec un message corrigé, garde la sienne.
 */
export function stableReference(d: BookingDetails): string {
  const hash = sha256([d.vehicule, d.email.toLowerCase(), d.trajets.map((t) => [t.sens, t.debut, t.fin])]);
  return `BA-${[...hash.subarray(0, 5)].map((byte) => ALPHABET[byte % ALPHABET.length]).join("")}`;
}

/** Une ligne reste une ligne : ces champs vont dans des objets d'e-mail. */
const line = (s: string) => s.replace(/[\p{Cc}\u2028\u2029]+/gu, " ").trim();

export const toTripMail = (d: BookingDetails, reference: string): TripMail => ({
  reference,
  type: d.type,
  trajets: d.trajets.map(({ sens, debut, fin, depart, arrivee }) => ({ sens, debut, fin, depart: line(depart), arrivee: line(arrivee) })),
  vehicule: d.vehicule,
  passagers: d.passagers,
  fauteuils: d.fauteuils,
  bagages: line(d.bagages),
  vol: line(d.vol),
  ...(d.volRetour && { volRetour: line(d.volRetour) }),
  nom: line(d.nom),
  email: d.email,
  telephone: d.telephone,
  message: d.message,
  ...(d.langue && { langue: d.langue }),
});
