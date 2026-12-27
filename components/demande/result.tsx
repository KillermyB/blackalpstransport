"use client";

import { Check, MessageCircle, TriangleAlert } from "lucide-react";
import { useEffect, useRef, type ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";
import type { AskedTime, RequestState, TripMail } from "@/lib/email/types";
import { answerMessage, chatHref, momentOf } from "./text";

/** Ce que le serveur a fait de la réponse ; vide quand la page vient d'être ouverte. */
export type Outcome = { emailClient?: boolean; rappel?: string | null; agenda?: boolean | null; /** La demande avait déjà reçu une réponse : aucun nouvel e-mail */ deja?: boolean; note: string; demande?: AskedTime[] };

const titles: Record<Exclude<RequestState, "attente">, string> = {
  confirme: "Trajet confirmé",
  refuse: "Demande déclinée",
  annule: "Trajet annulé",
};

const already: typeof titles = {
  confirme: "Vous aviez déjà confirmé ce trajet.",
  refuse: "Vous aviez déjà décliné cette demande.",
  annule: "Vous aviez déjà annulé ce trajet.",
};

function Line({ ok, children }: { ok: boolean; children: ReactNode }) {
  return (
    <li className="flex gap-3.5 border-b border-neige/20 py-3.5 leading-snug lg:py-4">
      {ok
        ? <Check aria-hidden size={20} strokeWidth={1.5} className="mt-px shrink-0" />
        : <TriangleAlert aria-hidden size={20} strokeWidth={1.5} className="mt-px shrink-0 text-erreur-clair" />}
      <span className="min-w-0 [overflow-wrap:anywhere]">{children}</span>
    </li>
  );
}

/** Ce qui est fait, ce qui reste à faire. */
export function Result({ trip, state, outcome, rappel }: { trip: TripMail; state: Exclude<RequestState, "attente">; outcome: Outcome | null; rappel?: string | null }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!outcome) return;
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [outcome]);

  const lines: ReactNode[] = [];
  const add = (ok: boolean, text: ReactNode) => lines.push(<Line key={lines.length} ok={ok}>{text}</Line>);
  const { emailClient, agenda, deja } = outcome ?? {};
  const chat = emailClient === false ? chatHref(trip.telephone, answerMessage(trip, state, outcome?.note ?? "", outcome?.demande)) : null;
  if (deja) add(false, <>{already[state]} {trip.nom} n’a pas reçu de nouvel e-mail.</>);
  if (emailClient === true) add(true, <>E-mail envoyé à {trip.nom}, {trip.email}</>);
  if (emailClient === false) add(false, <>L’e-mail à {trip.nom} n’est pas parti. {chat ? "Le message est prêt ci-dessous." : `Appelez-le au ${trip.telephone}.`}</>);
  if (state === "confirme" && rappel) add(true, <span className="nums">Rappel automatique au client {momentOf(rappel)}</span>);
  if (state === "confirme" && rappel === null) add(false, <>Pas de rappel automatique pour ce trajet. Pensez à écrire au client la veille.</>);
  if (state === "annule" && rappel) add(false, <>Le rappel automatique du {momentOf(rappel)} n’a pas pu être arrêté. Prévenez le client qu’il ne compte plus.</>);
  if (agenda === true) add(true, "Agenda Google mis à jour");
  if (agenda === false) add(false, "L’agenda Google n’a pas été mis à jour. Corrigez-le à la main.");
  if (agenda === null && state === "confirme") add(false, "L’agenda Google n’est pas relié. Notez ce trajet dans votre agenda.");

  return (
    <div className="wrap pb-3 pt-26 lg:grid lg:grid-cols-12 lg:items-end lg:gap-x-12 lg:pb-6 lg:pt-36">
      <div className="@container lg:col-span-7">
        <h1 ref={title} tabIndex={-1} className="-ml-[0.03em] w-min text-[17cqw] font-[340] leading-none tracking-[-0.04em] outline-none [font-stretch:125%] sm:text-[min(14cqw,7rem)]">{titles[state]}</h1>
      </div>
      <div className="mt-6 lg:col-span-5 lg:mt-0">
        {lines.length > 0 ? (
          <ul className="border-t border-neige/20">{lines}</ul>
        ) : (
          <p className="max-w-[40ch] text-neige/85">
            {state === "confirme" ? "Vous avez déjà confirmé ce trajet." : `Vous avez déjà répondu à ${trip.nom}. Il n’y a plus rien à faire ici.`}
          </p>
        )}
        {chat && (
          <ButtonLink href={chat} variant="snow" className="mt-5 min-h-14 w-full">
            <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer le message par WhatsApp
          </ButtonLink>
        )}
      </div>
    </div>
  );
}
