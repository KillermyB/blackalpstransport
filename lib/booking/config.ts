// Séparé des schémas : les pages qui n'ont besoin que des réglages ne chargent pas zod.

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
