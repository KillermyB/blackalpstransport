"use client";

import { Loader2, MessageCircle } from "lucide-react";
import { useEffect, useId, useRef } from "react";
import { inputClass } from "@/components/booking/fields";
import { Button } from "@/components/ui/button";
import type { AskedTime, RequestAction, TripMail } from "@/lib/email/types";
import { answerMessage, chatHref, NOTE_MAX } from "./text";

export type Answer = Exclude<RequestAction, "lire">;
export type FailureCode = "invalid" | "expired" | "not_configured" | "rate_limited" | "error" | "network";

const words: Record<Answer, { title: string; text: string; placeholder: string; back: string; send: string; sending: string }> = {
  confirmer: {
    title: "Confirmer le trajet",
    text: "reçoit la confirmation par e-mail.",
    placeholder: "Prix, nom du chauffeur, lieu exact…",
    back: "Retour",
    send: "Confirmer et envoyer",
    sending: "Envoi en cours",
  },
  refuser: {
    title: "Décliner la demande\u00A0?",
    text: "apprend par e-mail que vous ne pouvez pas faire ce trajet.",
    placeholder: "Une autre heure possible, une excuse…",
    back: "Retour",
    send: "Oui, décliner",
    sending: "Envoi en cours",
  },
  annuler: {
    title: "Annuler ce trajet\u00A0?",
    text: "apprend l’annulation par e-mail.",
    placeholder: "La raison, une autre solution…",
    back: "Garder le trajet",
    send: "Oui, annuler",
    sending: "Annulation en cours",
  },
};

export type Failure = { ok: false; code: FailureCode; message?: string; /** Réessayer ne servirait à rien */ final?: boolean };

const failures: Record<FailureCode, string> = {
  network: "Pas de réponse du site. Vérifiez la connexion, puis réessayez. Votre mot est toujours là.",
  error: "L’envoi n’a pas abouti. Réessayez dans un instant. Votre mot est toujours là.",
  rate_limited: "Trop d’essais à la suite. Attendez quelques minutes, puis réessayez.",
  not_configured: "L’envoi d’e-mails n’est pas encore activé sur le site. Répondez par WhatsApp ou par téléphone.",
  invalid: "Le site ne reconnaît plus ce lien. Répondez par WhatsApp ou par téléphone.",
  expired: "Ce lien n’est plus valable. Répondez par WhatsApp ou par téléphone.",
};
const canRetry = ({ code, final }: Failure) => !final && (code === "network" || code === "error" || code === "rate_limited");

const states = { confirmer: "confirme", refuser: "refuse", annuler: "annule" } as const;

type Props = {
  trip: TripMail;
  /** Heures d'origine, si l'agenda en donne d'autres */
  demande?: AskedTime[];
  answer: Answer;
  note: string;
  onNote: (note: string) => void;
  onBack: () => void;
  onSend: () => void;
  sending: boolean;
  failure: Failure | null;
  dark?: boolean;
};

/** Deuxième temps d'une réponse, au même endroit : un mot facultatif, puis l'envoi. */
export function ReplyStep({ trip, demande, answer, note, onNote, onBack, onSend, sending, failure, dark = false }: Props) {
  const w = words[answer];
  const id = useId();
  const title = useRef<HTMLHeadingElement>(null);
  const alert = useRef<HTMLDivElement>(null);
  /** Un double appui sur le premier bouton tombe sur celui-ci : il attend un instant. */
  const openedAt = useRef(0);

  useEffect(() => {
    openedAt.current = performance.now();
    title.current?.focus({ preventScroll: true });
    // Le volet du téléphone est déjà sous le pouce : la page ne bouge que si l'étape sort de l'écran.
    const box = title.current?.closest("section");
    const seen = box?.getBoundingClientRect();
    if (seen && (seen.top < 80 || seen.bottom > window.innerHeight)) box?.scrollIntoView({ block: "center" });
  }, []);
  useEffect(() => {
    if (failure) alert.current?.focus();
  }, [failure]);

  const soft = dark ? "text-brume" : "text-granit";
  const chat = failure && chatHref(trip.telephone, answerMessage(trip, states[answer], note, demande));
  return (
    <section
      aria-labelledby={`${id}-titre`}
      className="demande-in"
      onKeyDown={(e) => e.key === "Escape" && !sending && onBack()}
    >
      <h2 ref={title} id={`${id}-titre`} tabIndex={-1} className="display-md outline-none">{w.title}</h2>
      <p className={`mt-1 leading-snug [overflow-wrap:anywhere] ${soft}`}>{trip.nom} {w.text}</p>

      <label htmlFor={id} className="mb-1.5 mt-4 block font-medium leading-snug">
        Un mot pour {trip.nom.length > 28 ? "le client" : trip.nom} <span className={`font-normal ${soft}`}>(facultatif)</span>
      </label>
      <textarea
        id={id}
        rows={2}
        maxLength={NOTE_MAX}
        readOnly={sending}
        value={note}
        onChange={(e) => onNote(e.target.value)}
        placeholder={w.placeholder}
        aria-describedby={`${id}-aide`}
        className={`${inputClass} max-h-48 resize-none py-3 leading-snug [field-sizing:content] ${dark ? "focus-visible:outline-neige" : ""}`}
      />
      <p id={`${id}-aide`} className={`small mt-1 flex justify-between gap-4 ${soft}`}>
        <span>Il part tel quel dans l’e-mail{trip.langue === "en" && ", écrit en anglais\u00A0: ce client lit le site en anglais"}.{answer === "confirmer" && " Le client attend le prix."}</span>
        <span className="nums shrink-0"><span className="sr-only">Signes utilisés&nbsp;: </span>{note.length}&nbsp;/&nbsp;{NOTE_MAX}</span>
      </p>

      {failure && (
        <div ref={alert} role="alert" tabIndex={-1} className={`mt-3 border-t pt-3 outline-none ${dark ? "border-erreur-clair text-erreur-clair" : "border-erreur text-erreur"}`}>
          <p className="font-medium leading-snug">{((failure.code === "error" || failure.code === "expired") && failure.message) || failures[failure.code]}</p>
          {chat && (
            <a href={chat} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-2 underline underline-offset-4">
              <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer cette réponse par WhatsApp
            </a>
          )}
        </div>
      )}

      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)] gap-2.5">
        <Button variant={dark ? "ghost" : "outline"} aria-disabled={sending} onClick={() => !sending && onBack()} className="min-h-14 max-sm:px-4">{w.back}</Button>
        {(!failure || canRetry(failure)) && (
          <Button
            variant={dark ? "snow" : "black"}
            aria-disabled={sending}
            onClick={(e) => {
              // Le deuxième clic d'un double appui ne compte pas comme une réponse.
              if (sending || (e.detail > 0 && performance.now() - openedAt.current < 600)) return;
              onSend();
            }}
            className="min-h-14 max-sm:px-3"
          >
            {sending && <Loader2 aria-hidden size={18} strokeWidth={1.5} className="animate-spin motion-reduce:animate-none" />}
            {sending ? w.sending : failure ? "Réessayer" : w.send}
          </Button>
        )}
      </div>
      <p role="status" className="sr-only">{sending ? w.sending : ""}</p>
    </section>
  );
}
