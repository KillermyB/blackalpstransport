import "server-only";
import { createCipheriv, createDecipheriv, hkdfSync, randomBytes } from "node:crypto";
import { deflateRawSync, inflateRawSync } from "node:zlib";
import { z } from "zod";
import { tripTypes } from "@/lib/booking/types";
import type { VehicleId } from "@/lib/fleet";
import { langs } from "@/lib/i18n";
import type { TripMail } from "./types";

/**
 * Le site n'a pas de base de données : la demande voyage dans le lien reçu par
 * l'entreprise, chiffrée (AES-256-GCM). Le jeton est placé après le # de
 * l'adresse, que les navigateurs n'envoient jamais au serveur : il n'apparaît
 * dans aucun journal. Il est illisible et ne peut pas être modifié.
 *
 * La clé est dérivée de RESEND_API_KEY : changer cette clé rend les anciens
 * liens inutilisables.
 */

const VERSION = 1;
const IV_BYTES = 12;
const TAG_BYTES = 16;
/** Le lien reste utile quelques jours après le trajet. */
const GRACE_MS = 3 * 86_400_000;

/** Mots communs à toutes les demandes, pour un lien plus court. Les changer oblige à changer VERSION. */
const DICTIONARY = Buffer.from(
  '"etat":"confirme","rappels":[],"etat":"attente","rappels":[{"sens":"retour","id":"","envoi":"},{"cree":"expire":,"trip":{"reference":"BA-","type":"mise-a-disposition","aller-retour","aller-simple","trajets":[{"sens":"aller","debut":"2027-01-01T00:00:00.000Z","fin":"2027-01-01T00:00:00.000Z","depart":"Genève Aéroport","arrivee":"Granges"}],"vehicule":"classe-s","sprinter","pmr","classe-v","passagers":1,"fauteuils":0,"bagages":"","vol":"","nom":"","email":"@gmail.com","telephone":"+41 79 ","message":""}}',
);

const instant = z.iso.datetime();
const text = (max: number) => z.string().max(max);
const sens = z.enum(["aller", "retour"]);
const trip = z.strictObject({
  reference: z.string().regex(/^BA-[A-Z0-9]{4,10}$/),
  type: z.enum(tripTypes),
  trajets: z.array(z.strictObject({ sens, debut: instant, fin: instant, depart: text(160), arrivee: text(160) })).min(1).max(2),
  vehicule: z.enum(["classe-s", "classe-v", "sprinter", "pmr"] as const satisfies readonly VehicleId[]),
  passagers: z.number().int().min(1).max(16),
  fauteuils: z.number().int().min(0).max(4),
  bagages: text(120),
  vol: text(40),
  volRetour: text(40).optional(),
  nom: text(100),
  email: z.email().max(160),
  telephone: text(30),
  message: text(1300),
  langue: z.enum(langs).optional(),
});
/** « avis » : l'e-mail du lendemain, programmé et annulé avec les rappels. */
const reminder = z.strictObject({ sens: z.enum(["aller", "retour", "avis"]), id: z.string().regex(/^[\w-]{1,100}$/), envoi: instant });
const content = z.strictObject({
  etat: z.enum(["attente", "confirme"]),
  rappels: z.array(reminder).max(3),
  /** Création de la demande : date stable du fichier d'agenda. */
  cree: z.number().int(),
  /** Début de l'empreinte de la demande : l'agenda dit si le client l'a corrigée depuis. */
  print: z.string().regex(/^[0-9a-f]{12}$/).optional(),
  expire: z.number().int(),
  trip,
});

export type Reminder = z.output<typeof reminder>;
export type Token = Omit<z.output<typeof content>, "trip"> & { trip: TripMail };
export type Opened = { ok: true; token: Token } | { ok: false; code: "invalid" | "expired" | "not_configured" };

function key(): Buffer | null {
  const secret = process.env.RESEND_API_KEY?.trim();
  return secret ? Buffer.from(hkdfSync("sha256", secret, "blackalpstransport", "lien-demande", 32)) : null;
}

/** Null si la clé Resend manque ou si la demande ne passerait pas la relecture. */
export function sealToken(t: Omit<Token, "expire">): string | null {
  const secret = key();
  const expire = Math.max(...t.trip.trajets.map((l) => Date.parse(l.fin))) + GRACE_MS;
  const checked = content.safeParse({ ...t, expire });
  if (!secret || !checked.success) return null;
  const head = Buffer.from([VERSION]);
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", secret, iv, { authTagLength: TAG_BYTES }).setAAD(head);
  const plain = deflateRawSync(JSON.stringify(checked.data), { level: 9, dictionary: DICTIONARY });
  return Buffer.concat([head, iv, cipher.update(plain), cipher.final(), cipher.getAuthTag()]).toString("base64url");
}

export function openToken(jeton: string, now = Date.now()): Opened {
  const secret = key();
  if (!secret) return { ok: false, code: "not_configured" };
  const invalid = { ok: false, code: "invalid" } as const;
  if (!/^[\w-]{40,12000}$/.test(jeton)) return invalid;
  const raw = Buffer.from(jeton, "base64url");
  if (raw[0] !== VERSION || raw.toString("base64url") !== jeton) return invalid;
  let data: unknown;
  try {
    const end = raw.length - TAG_BYTES;
    const decipher = createDecipheriv("aes-256-gcm", secret, raw.subarray(1, 1 + IV_BYTES), { authTagLength: TAG_BYTES })
      .setAAD(raw.subarray(0, 1))
      .setAuthTag(raw.subarray(end));
    const plain = Buffer.concat([decipher.update(raw.subarray(1 + IV_BYTES, end)), decipher.final()]);
    data = JSON.parse(inflateRawSync(plain, { dictionary: DICTIONARY, maxOutputLength: 64 * 1024 }).toString("utf8"));
  } catch {
    return invalid;
  }
  const checked = content.safeParse(data);
  if (!checked.success) return invalid;
  return checked.data.expire <= now ? { ok: false, code: "expired" } : { ok: true, token: checked.data };
}
