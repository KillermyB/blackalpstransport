import type { VehicleId } from "@/lib/fleet";
import type { TripType } from "@/lib/booking/config";
import type { Lang } from "@/lib/i18n";

/** Contrat commun aux e-mails : modèles, envoi et page de réponse de l'entreprise. */

export type MailLeg = {
  sens: "aller" | "retour";
  /** Instants ISO en UTC ; toujours affichés à l'heure suisse. */
  debut: string;
  fin: string;
  depart: string;
  /** Vide pour une mise à disposition */
  arrivee: string;
};

export type TripMail = {
  reference: string;
  type: TripType;
  trajets: MailLeg[];
  vehicule: VehicleId;
  passagers: number;
  fauteuils: number;
  bagages: string;
  vol: string;
  /** Aller-retour seulement ; `vol` est alors celui de l'aller */
  volRetour?: string;
  nom: string;
  email: string;
  telephone: string;
  message: string;
  /** Celle de la page où la demande a été écrite, et des e-mails au client ; absente : français */
  langue?: Lang;
};

export type ContactMail = { nom: string; email: string; telephone: string; message: string; langue?: Lang };

export type ReviewMail = { note: number; avis: string; nom: string; email: string; trajet: string; reference: string; langue?: Lang };

export type Email = { subject: string; html: string; text: string };

/** Corps de POST /api/demande. Le jeton vient du lien reçu par l'entreprise, après le # de l'adresse. */
export type RequestAction = "lire" | "confirmer" | "refuser" | "annuler";
export type RequestBody = {
  jeton: string;
  action: RequestAction;
  note?: string;
  /** Pour confirmer : les heures de départ que la page montrait. */
  vu?: string[];
};

export type RequestState = "attente" | "confirme" | "refuse" | "annule";
/** Heure demandée par le client pour un trajet que l'entreprise a déplacé dans son agenda. */
export type AskedTime = Pick<MailLeg, "sens" | "debut">;
export type RequestResponse =
  | {
      ok: true;
      etat: RequestState;
      /** Aux heures de l'agenda, si l'entreprise y a déplacé le trajet avant de répondre. */
      trip: TripMail;
      /**
       * Demande à confirmer : les heures d'origine des trajets déplacés. En réponse à une confirmation,
       * etat vaut encore « attente » : l'agenda donnait une autre heure que la page, rien n'est parti.
       */
      demande?: AskedTime[];
      /** Demande à confirmer : le client l'a corrigée depuis, la réponse se donne depuis le dernier e-mail. */
      corrigee?: boolean;
      /** Trajet confirmé : ce lien, ou `jeton`, permet de l'annuler. */
      annulable?: boolean;
      /** La demande avait déjà reçu une réponse : rien n'a été renvoyé, etat donne la réponse en place. */
      deja?: boolean;
      /** Après une action : l'e-mail au client est-il parti ? */
      emailClient?: boolean;
      /**
       * Rappel programmé la veille (ISO), ou null s'il n'y en a pas. Après une annulation,
       * une date signifie que ce rappel n'a pas pu être annulé et partira quand même.
       */
      rappel?: string | null;
      /** L'agenda Google a-t-il été mis à jour ? null quand il n'est pas relié. */
      agenda?: boolean | null;
      /** Après une confirmation : jeton qui permet encore d'annuler. */
      jeton?: string;
    }
  /** corrected : le client a corrigé sa demande, ce lien montre l'ancienne version. */
  | { ok: false; code: "invalid" | "expired" | "corrected" | "not_configured" | "rate_limited" | "error"; message: string };
