"use client";

import { CalendarPlus, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { whatsappHref } from "@/lib/site";
import { whatsappMessage, type Contact, type Draft } from "./draft";
import { PhoneLink } from "./fields";
import { calendarFile } from "./ics";
import { TripPhoto, TripRows } from "./ticket";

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
      {message} <PhoneLink />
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
        Renvoyez votre demande&nbsp;: si elle est déjà arrivée, elle ne comptera qu’une fois. Vous pouvez aussi l’envoyer par WhatsApp, le message est déjà rédigé, ou nous appeler au <PhoneLink />.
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

/** Agenda non relié : le message est prêt dans WhatsApp, le visiteur l'envoie lui-même. */
export function Handoff({ draft, contact, onEdit }: { draft: Draft; contact: Contact; onEdit: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <div className="booking-panel text-center" data-move="fade">
      <TripPhoto draft={draft} />
      <h1 ref={title} tabIndex={-1} className="booking-title mt-3 outline-none">Il reste à appuyer sur Envoyer dans WhatsApp</h1>
      <p className="mx-auto mt-3 max-w-[56ch] text-neige/85">
        Le message contient déjà toute votre demande. Nous vous répondons avec le prix et la confirmation.
      </p>
      <div className="mt-6 grid justify-center gap-3 sm:flex sm:flex-wrap">
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="snow" className="min-h-14">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Ouvrir WhatsApp
        </ButtonLink>
        <AddToCalendar draft={draft} />
        <Button variant="ghost" onClick={onEdit} className="min-h-14">Modifier la demande</Button>
      </div>
      <p className="mt-5 text-brume">Pas de WhatsApp&nbsp;? Appelez-nous au <PhoneLink className="text-neige" />.</p>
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
    <div className="booking-panel text-center" data-move="fade">
      <TripPhoto draft={draft} />
      <h1 ref={title} tabIndex={-1} className="booking-title mt-3 outline-none">Votre demande est bien arrivée</h1>
      <p className="mx-auto mt-3 max-w-[60ch] text-neige/85">
        Nous vérifions le trajet, puis nous vous répondons avec le prix et la confirmation. Attendez notre réponse avant de compter dessus.
      </p>
      <div className="mt-6"><TripRows draft={draft} /></div>
      <p className="mx-auto mt-6 max-w-[60ch] text-brume">
        Référence <strong className="nums font-medium text-neige [overflow-wrap:anywhere]">{reference}</strong>.{" "}
        {emailSent ? (
          <>Une copie part {email ? <>à <span className="text-neige [overflow-wrap:anywhere]">{email}</span></> : "par e-mail"}, regardez aussi dans les courriers indésirables.</>
        ) : (
          "Notez-la, la copie par e-mail n’a pas pu partir."
        )}{" "}
        Une question&nbsp;? <PhoneLink className="text-neige" />
      </p>
      <div className="mt-6 grid justify-center gap-3 sm:flex sm:flex-wrap">
        <ButtonLink href="/" variant="snow" className="min-h-14">Retour à l’accueil</ButtonLink>
        <AddToCalendar draft={draft} reference={reference} />
        <Button variant="ghost" onClick={onRestart} className="min-h-14">Faire une autre demande</Button>
      </div>
    </div>
  );
}
