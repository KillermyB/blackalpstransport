"use client";

import { MessageCircle, Phone } from "lucide-react";
import { useEffect, useRef } from "react";
import { Button, ButtonLink } from "@/components/ui/button";
import { site, telHref, whatsappHref } from "@/lib/site";
import { whatsappMessage, type Contact, type Draft } from "./draft";
import { PhoneLink } from "./fields";
import { Ticket } from "./ticket";

/** L'envoi en ligne n'a pas abouti : la demande part par WhatsApp ou téléphone. */
export function Fallback({ draft, contact, onRetry }: { draft: Draft; contact: Contact; onRetry: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <section aria-labelledby="b-secours" className="rounded-card bg-laque p-6 text-neige sm:p-8">
      <h3 id="b-secours" ref={title} tabIndex={-1} className="display-md scroll-mt-28 outline-none">
        La réservation en ligne n’est pas disponible pour le moment
      </h3>
      <p className="mt-4 max-w-[56ch] text-neige/85">
        L’envoi n’a pas abouti et votre demande n’est pas enregistrée.
        Envoyez-la par WhatsApp&nbsp;: le message est déjà rédigé avec tout ce que vous avez saisi. Vous pouvez aussi nous appeler.
      </p>
      <div className="mt-6 grid gap-3 sm:flex sm:flex-wrap">
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="snow">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Envoyer par WhatsApp
        </ButtonLink>
        <ButtonLink href={telHref} variant="ghost" className="nums">
          <Phone aria-hidden size={18} strokeWidth={1.5} /> {site.phone}
        </ButtonLink>
        <button type="button" onClick={onRetry} className="inline-flex min-h-12 items-center justify-center px-3 underline underline-offset-4">
          Réessayer en ligne
        </button>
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
        <h2 ref={title} tabIndex={-1} className="display-lg max-w-[18ch] outline-none">Il reste à appuyer sur Envoyer dans WhatsApp</h2>
        <p className="lead mt-5 max-w-[46ch]">
          Le message contient déjà toute votre demande. Nous la recevons dès que vous l’envoyez, puis nous vous répondons avec le prix et la confirmation.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href={whatsappHref(whatsappMessage(draft, contact))} variant="black" className="min-h-14">
            <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> Ouvrir WhatsApp
          </ButtonLink>
          <Button variant="outline" onClick={onEdit} className="min-h-14">Modifier la demande</Button>
        </div>
        <p className="mt-8">Pas de WhatsApp&nbsp;? Appelez-nous au <PhoneLink />.</p>
      </div>
      <aside aria-label="Votre trajet" className="self-start"><Ticket draft={draft} month={Number(draft.date.slice(5, 7)) || 1} /></aside>
    </div>
  );
}

export function Confirmation({ draft, email, reference, onRestart }: { draft: Draft; email: string; reference: string; onRestart: () => void }) {
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    title.current?.focus({ preventScroll: true });
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[minmax(0,1fr)_26rem]">
      <div>
        <h2 ref={title} tabIndex={-1} className="display-lg max-w-[16ch] outline-none">Votre demande est bien arrivée</h2>
        <p className="lead mt-5 max-w-[46ch]">
          Elle est inscrite dans notre agenda. Ce n’est pas encore une réservation confirmée&nbsp;: attendez notre réponse avant de compter sur ce trajet.
        </p>
        <p className="mt-8 border-y border-encre/15 py-5">
          <span className="small block text-granit">Votre référence</span>
          <span className="display-md nums [overflow-wrap:anywhere]">{reference}</span>
        </p>
        <h3 className="mt-10 text-[1.1875rem] font-medium">Et maintenant</h3>
        <ol className="mt-3 max-w-[54ch] divide-y divide-encre/15">
          <li className="py-4">
            Vous recevez une copie de la demande à l’adresse <strong className="font-medium [overflow-wrap:anywhere]">{email}</strong>. Si elle n’arrive pas, regardez dans les courriers indésirables.
          </li>
          <li className="py-4">Nous vérifions le trajet, puis nous vous répondons avec le prix et la confirmation.</li>
          <li className="py-4">
            Une question, un changement&nbsp;? Appelez-nous au{" "}
            <PhoneLink /> avec votre référence.
          </li>
        </ol>
        <div className="mt-8 flex flex-wrap gap-3">
          <ButtonLink href="/" variant="black">Retour à l’accueil</ButtonLink>
          <Button variant="outline" onClick={onRestart}>Faire une autre demande</Button>
        </div>
      </div>
      <aside aria-label="Votre trajet" className="self-start"><Ticket draft={draft} month={Number(draft.date.slice(5, 7)) || 1} /></aside>
    </div>
  );
}
