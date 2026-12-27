"use client";

import { CalendarPlus, MessageCircle } from "lucide-react";
import { useEffect, useRef } from "react";
import { useLang } from "@/components/site/lang";
import { Button, ButtonLink } from "@/components/ui/button";
import { say } from "@/lib/messages";
import { whatsappHref } from "@/lib/site";
import { mailRequestHref, whatsappMessage, type Contact, type Draft } from "./draft";
import { PhoneLink } from "./fields";
import { calendarFile } from "./ics";
import { Arrival, TripLines } from "./ticket";

/** Le trajet demandé dans l'agenda du visiteur : un fichier fabriqué sur place, marqué « à confirmer ». */
function AddToCalendar({ draft, reference }: { draft: Draft; reference?: string }) {
  const { lang, t } = useLang();
  const save = () => {
    const url = URL.createObjectURL(new Blob([calendarFile(draft, Date.now(), reference, lang)], { type: "text/calendar;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = t("trajet-black-alps-a-confirmer.ics", "black-alps-ride-to-be-confirmed.ics");
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
  };
  return (
    <Button variant="ghost" onClick={save} className="min-h-14">
      <CalendarPlus aria-hidden size={18} strokeWidth={1.5} /> {t("Ajouter à mon agenda", "Add to my calendar")}
    </Button>
  );
}

/** Refus du serveur sans champ précis : le message vient sous les yeux, où que soit la page. */
export function Refused({ message }: { message: string }) {
  const { lang, t } = useLang();
  const box = useRef<HTMLParagraphElement>(null);
  useEffect(() => {
    box.current?.focus({ preventScroll: true });
    box.current?.scrollIntoView({ block: "center", behavior: "instant" });
  }, []);
  return (
    <p ref={box} role="alert" tabIndex={-1} className="rounded-control border border-erreur-clair p-4 text-center font-medium text-erreur-clair outline-none">
      {say(lang, message)} {t("Vous pouvez aussi nous appeler au", "You can also call us on")} <PhoneLink />.
    </p>
  );
}

/** Pas de réponse sûre du serveur : la demande est peut-être arrivée. La renvoyer ne crée pas de doublon. */
export function Fallback({ draft, contact, onRetry }: { draft: Draft; contact: Contact; onRetry: () => void }) {
  const { lang, t } = useLang();
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => title.current?.focus(), []);
  return (
    <section aria-labelledby="b-secours" className="rounded-card border border-neige/25 p-6 text-center sm:p-8">
      <h3 id="b-secours" ref={title} tabIndex={-1} className="display-md scroll-mt-28 outline-none">
        {t("Nous n’avons pas pu confirmer l’envoi", "We could not confirm that it was sent")}
      </h3>
      <p className="mx-auto mt-4 max-w-[56ch] text-neige/85">
        {t(
          "Renvoyez votre demande\u00A0: si elle est déjà arrivée, elle ne comptera qu’une fois. Vous pouvez aussi l’envoyer par WhatsApp, où le message est déjà rédigé, ou nous appeler au",
          "Send your request again: if it has already arrived, it will only count once. You can also send it by WhatsApp, where the message is ready, or call us on",
        )}{" "}
        <PhoneLink />.
      </p>
      <div className="mt-6 grid justify-center gap-3 sm:flex sm:flex-wrap">
        <Button variant="snow" onClick={onRetry}>{t("Renvoyer la demande", "Send again")}</Button>
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact, lang))} variant="ghost">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> {t("Envoyer par WhatsApp", "Send by WhatsApp")}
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
  const { lang, t } = useLang();
  const title = useArrival();
  return (
    <Arrival draft={draft}>
      <h1 ref={title} tabIndex={-1} className="booking-title mt-3 outline-none">{t("Votre demande est prête dans WhatsApp", "Your request is ready in WhatsApp")}</h1>
      <p className="mx-auto mt-2 max-w-[60rem] text-balance text-neige/85">
        {t("Appuyez sur «\u00A0Envoyer\u00A0» dans la conversation. Nous y répondons avec le prix et la confirmation.", "Tap “Send” in the chat. We reply there with the price and the confirmation.")}
      </p>
      <div className="trip-lines"><TripLines draft={draft} /></div>
      <div className="mt-5 grid justify-center gap-x-3 gap-y-2.5 sm:flex sm:flex-wrap">
        <ButtonLink href={whatsappHref(whatsappMessage(draft, contact, lang))} variant="snow" className="min-h-14">
          <MessageCircle aria-hidden size={18} strokeWidth={1.5} /> {t("Ouvrir WhatsApp", "Open WhatsApp")}
        </ButtonLink>
        <AddToCalendar draft={draft} />
        <div className="flex justify-center gap-x-3">
          <button type="button" onClick={onEdit} className={quiet}><span className="nav-label">{t("Modifier", "Change")}</span></button>
          <button type="button" onClick={onRestart} className={quiet}><span className="nav-label">{t("Nouvelle demande", "New request")}</span></button>
        </div>
      </div>
      <p className="mt-3 text-balance text-brume">
        {t("Pas de WhatsApp\u00A0?", "No WhatsApp?")} <a href={mailRequestHref(draft, contact, lang)} className="text-neige underline underline-offset-4">{t("Envoyez la demande par e-mail", "Send the request by email")}</a> {t("ou appelez-nous au", "or call us on")} <PhoneLink className="text-neige" />.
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
  const { t } = useLang();
  const title = useArrival();
  return (
    <Arrival draft={draft} long>
      <h1 ref={title} tabIndex={-1} className="booking-title mt-3 outline-none">{t("Votre demande est bien arrivée", "Your request has arrived")}</h1>
      <p className="mx-auto mt-2 max-w-[60rem] text-balance text-neige/85">
        {t("Nous vous répondons avec le prix. Le trajet est réservé quand vous recevez notre confirmation.", "We reply with the price. The ride is booked when you receive our confirmation.")}
      </p>
      <div className="trip-lines"><TripLines draft={draft} /></div>
      <p className="mx-auto mt-3 max-w-[60rem] text-balance text-brume">
        {t("Référence", "Reference")} <strong className="nums font-medium text-neige [overflow-wrap:anywhere]">{reference}</strong>.{" "}
        {emailSent ? (
          <>{t("Une copie part", "A copy is on its way")} {email ? <>{t("à", "to")} <span className="text-neige [overflow-wrap:anywhere]">{email}</span></> : t("par e-mail", "by email")}. {t("Si vous ne la voyez pas, regardez dans les courriers indésirables.", "If you don’t see it, check your spam folder.")}</>
        ) : (
          t("Notez-la, la copie par e-mail n’a pas pu partir.", "Please note it down, the email copy could not be sent.")
        )}{" "}
        {t("Une question\u00A0? Appelez-nous au", "Any questions? Call us on")} <PhoneLink className="text-neige" />.
      </p>
      <div className="mt-5 grid justify-center gap-x-3 gap-y-2.5 sm:flex sm:flex-wrap">
        <ButtonLink href="/" variant="snow" className="min-h-14">{t("Retour à l’accueil", "Back to the home page")}</ButtonLink>
        <AddToCalendar draft={draft} reference={reference} />
        <button type="button" onClick={onRestart} className={quiet}><span className="nav-label">{t("Nouvelle demande", "New request")}</span></button>
      </div>
    </Arrival>
  );
}
