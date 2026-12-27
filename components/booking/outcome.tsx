"use client";

import { CalendarPlus, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { whatsappHref } from "@/lib/site";
import { mailRequestHref, whatsappMessage, type Contact, type Draft } from "./draft";
import { PhoneLink } from "./fields";
import { calendarFile } from "./ics";
import { Arrival, TripLines } from "./ticket";

/** Le trajet demandé dans l'agenda du visiteur : un fichier fabriqué sur place, marqué « à confirmer ». */
function AddToCalendar({ draft, reference }: { draft: Draft; reference?: string }) {
  const save = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(draft, Date.now(), reference)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "trajet-black-alps-a-confirmer.ics";
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  return (
    <Button variant="ghost" onClick={save} className="min-h-14">
      <CalendarPlus aria-hidden size={18} strokeWidth={1.5} /> Ajouter à mon agenda
    </Button>
  );
}

/** Refus du serveur sans champ précis : le message vient sous les yeux, où que soit la page. */
export function Refused({ message }: { message: string }) {
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, []);
  return (
    <p ref={box} role="alert" tabIndex={-1} className="rounded-control border border-erreur-clair p-4 text-center font-medium text-erreur-clair outline-none">
      {message} Vous pouvez aussi nous appeler au <PhoneLink />.
    </p>
  );
}

/** Pas de réponse sûre du serveur : la demande est peut-être arrivée. La renvoyer ne crée pas de doublon. */
export function Fallback({ draft, contact, onRetry }: { draft: Draft; contact: Contact; onRetry: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <section aria-labelledby="b-secours" className="rounded-card border border-neige/25 p-6 text-center sm:p-8">
      <h3 id="b-secours" ref={title} tabIndex={-1} className="display-md scroll-mt-28 outline-none">
        Nous n’avons pas pu confirmer l’envoi
      </h3>
      <p className="mx-auto mt-4 max-w-[56ch] text-neige/85">
        Renvoyez votre demande&nbsp;: si elle est déjà arrivée, elle ne comptera qu’une fois. Vous pouvez aussi l’envoyer par WhatsApp, où le message est déjà rédigé, ou nous appeler au <PhoneLink />.
      </p>
      <div className="mt-6 grid justify-center gap-3 sm:flex sm:flex-wrap">
        <Button variant="snow" onClick={onRetry}>Renvoyer la demande</Button>
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="ghost">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer par WhatsApp
        </ButtonLink>
      </div>
    </section>
  );
}

/** Le titre de fin reçoit le focus, et la page remonte dessus. */
function useArrival() {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return title;
}

const quiet = "inline-flex min-h-11 items-center self-center justify-self-center px-3 font-medium";

type HandoffProps = { draft: Draft; contact: Contact; onEdit: () => void; onRestart: () => void };

/** Agenda non relié : le message est prêt dans WhatsApp, le visiteur l'envoie lui-même. */
export function Handoff({ draft, contact, onEdit, onRestart }: HandoffProps) {
  const title = useArrival();
  return (
    <Arrival draft={draft}>
      <h1 ref={title} tabIndex={-1} className="booking-title mt-3 outline-none">Votre demande est prête dans WhatsApp</h1>
      <p className="mx-auto mt-2 max-w-[60rem] text-balance text-neige/85">
        Appuyez sur «&nbsp;Envoyer&nbsp;» dans la conversation. Nous y répondons avec le prix et la confirmation.
      </p>
      <div className="trip-lines"><TripLines draft={draft} /></div>
      <div className="mt-5 grid justify-center gap-x-3 gap-y-2.5 sm:flex sm:flex-wrap">
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="snow" className="min-h-14">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Ouvrir WhatsApp
        </ButtonLink>
        <AddToCalendar draft={draft} />
        <div className="flex justify-center gap-x-3">
          <button type="button" onClick={onEdit} className={quiet}><span className="nav-label">Modifier</span></button>
          <button type="button" onClick={onRestart} className={quiet}><span className="nav-label">Nouvelle demande</span></button>
        </div>
      </div>
      <p className="mt-3 text-balance text-brume">
        Pas de WhatsApp&nbsp;? <a href={mailRequestHref(draft, contact)} className="text-neige underline underline-offset-4">Envoyez la demande par e-mail</a> ou appelez-nous au <PhoneLink className="text-neige" />.
      </p>
    </Arrival>
  );
}

type ConfirmationProps = {
  draft: Draft;
  /** Inconnu quand la page a été rechargée */
  email?: string;
  /** La copie pour le client est partie */
  emailSent: boolean;
  reference: string;
  onRestart: () => void;
};

export function Confirmation({ draft, email, emailSent, reference, onRestart }: ConfirmationProps) {
  const title = useArrival();
  return (
    <Arrival draft={draft} long>
      <h1 ref={title} tabIndex={-1} className="booking-title mt-3 outline-none">Votre demande est bien arrivée</h1>
      <p className="mx-auto mt-2 max-w-[60rem] text-balance text-neige/85">
        Nous vous répondons avec le prix. Le trajet est réservé quand vous recevez notre confirmation.
      </p>
      <div className="trip-lines"><TripLines draft={draft} /></div>
      <p className="mx-auto mt-3 max-w-[60rem] text-balance text-brume">
        Référence <strong className="nums font-medium text-neige [overflow-wrap:anywhere]">{reference}</strong>.{" "}
        {emailSent ? (
          <>Une copie part {email ? <>à <span className="text-neige [overflow-wrap:anywhere]">{email}</span></> : "par e-mail"}. Si vous ne la voyez pas, regardez dans les courriers indésirables.</>
        ) : (
          "Notez-la, la copie par e-mail n’a pas pu partir."
        )}{" "}
        Une question&nbsp;? Appelez-nous au <PhoneLink className="text-neige" />.
      </p>
      <div className="mt-5 grid justify-center gap-x-3 gap-y-2.5 sm:flex sm:flex-wrap">
        <ButtonLink href="/" variant="snow" className="min-h-14">Retour à l’accueil</ButtonLink>
        <AddToCalendar draft={draft} reference={reference} />
        <button type="button" onClick={onRestart} className={quiet}><span className="nav-label">Nouvelle demande</span></button>
      </div>
    </Arrival>
  );
}
