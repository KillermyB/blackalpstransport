"use client";

import { CalendarPlus, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { whatsappHref } from "@/lib/site";
import { whatsappMessage, type Contact, type Draft } from "./draft";
import { PhoneLink } from "./fields";
import { calendarFile } from "./ics";
import { Ticket } from "./ticket";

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
    <div className="mt-6">
      <button type="button" onClick={save} className="-ml-2 inline-flex min-h-12 items-center gap-2 rounded-control px-2 underline decoration-encre/30 underline-offset-4 transition-colors duration-150 hover:decoration-encre active:bg-encre/6">
        <CalendarPlus aria-hidden size={18} strokeWidth={1.5} /> Ajouter à mon agenda
      </button>
      <p className="small text-granit">Le trajet y sera noté «&nbsp;à confirmer&nbsp;».</p>
    </div>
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
    <p ref={box} role="alert" tabIndex={-1} className="rounded-control border border-erreur bg-white p-4 font-medium text-erreur outline-none">
      {message} <PhoneLink />
    </p>
  );
}

/** Pas de réponse sûre du serveur : la demande est peut-être arrivée. La renvoyer ne crée pas de doublon. */
export function Fallback({ draft, contact, onRetry }: { draft: Draft; contact: Contact; onRetry: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <section aria-labelledby="b-secours" className="rounded-card bg-laque p-6 text-neige sm:p-8">
      <h3 id="b-secours" ref={title} tabIndex={-1} className="display-md scroll-mt-28 outline-none">
        Nous n’avons pas pu confirmer l’envoi
      </h3>
      <p className="mt-4 max-w-[56ch] text-neige/85">
        Renvoyez votre demande&nbsp;: si elle est déjà arrivée, elle ne comptera qu’une fois. Vous pouvez aussi l’envoyer par WhatsApp, le message est déjà rédigé, ou nous appeler au <PhoneLink />.
      </p>
      <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
        <Button variant="snow" onClick={onRetry}>Renvoyer la demande</Button>
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="ghost">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer par WhatsApp
        </ButtonLink>
      </div>
    </section>
  );
}

/** Agenda non relié : le message est prêt dans WhatsApp, le visiteur l'envoie lui-même. */
export function Handoff({ draft, contact, onEdit }: { draft: Draft; contact: Contact; onEdit: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div>
        <h1 ref={title} tabIndex={-1} className="display-lg max-w-[18ch] outline-none">Il reste à appuyer sur Envoyer dans WhatsApp</h1>
        <p className="lead mt-5 max-w-[46ch]">
          Le message contient déjà toute votre demande. Nous la recevons dès que vous l’envoyez, puis nous vous répondons avec le prix et la confirmation.
        </p>
        <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
          <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="black" className="min-h-14">
            <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Ouvrir WhatsApp
          </ButtonLink>
          <Button variant="outline" onClick={onEdit} className="min-h-14">Modifier la demande</Button>
        </div>
        <AddToCalendar draft={draft} />
        <p className="mt-6">Pas de WhatsApp&nbsp;? Appelez-nous au <PhoneLink />.</p>
      </div>
      <aside aria-label="Votre trajet" className="self-start"><Ticket draft={draft} month={Number(draft.date.slice(5, 7)) || 1} /></aside>
    </div>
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
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div>
        <h1 ref={title} tabIndex={-1} className="display-lg max-w-[16ch] outline-none">Votre demande est bien arrivée</h1>
        <p className="lead mt-5 max-w-[46ch]">
          Ce n’est pas encore une réservation confirmée&nbsp;: attendez notre réponse avant de compter sur ce trajet.
        </p>
        <p className="mt-8 border-y border-encre/15 py-5">
          <span className="small block text-granit">Votre référence</span>
          <span className="display-md nums [overflow-wrap:anywhere]">{reference}</span>
        </p>
        <h2 className="mt-10 text-[1.1875rem] font-medium">Et maintenant</h2>
        <ol className="mt-3 max-w-[54ch] divide-y divide-encre/15">
          <li className="py-4">
            {emailSent ? (
              <>Vous recevez une copie de la demande {email ? <>à l’adresse <strong className="font-medium [overflow-wrap:anywhere]">{email}</strong></> : "par e-mail"}. Si elle n’arrive pas, regardez dans les courriers indésirables.</>
            ) : (
              "Notez votre référence, la copie par e-mail n’a pas pu partir."
            )}
          </li>
          <li className="py-4">Nous vérifions le trajet, puis nous vous répondons avec le prix et la confirmation.</li>
          <li className="py-4">
            Une question, un changement&nbsp;? Appelez-nous au{" "}
            <PhoneLink /> avec votre référence.
          </li>
        </ol>
        <AddToCalendar draft={draft} reference={reference} />
        <div className="mt-8 grid gap-3 sm:flex sm:flex-wrap">
          <ButtonLink href="/" variant="black">Retour à l’accueil</ButtonLink>
          <Button variant="outline" onClick={onRestart}>Faire une autre demande</Button>
        </div>
      </div>
      <aside aria-label="Votre trajet" className="self-start"><Ticket draft={draft} month={Number(draft.date.slice(5, 7)) || 1} /></aside>
    </div>
  );
}
