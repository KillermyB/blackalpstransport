"use client";

import { ArrowRight, MessageCircle, Phone, RotateCw } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useRef, useTransition } from "react";
import { exitRow, RoadEnd } from "@/components/story/road-end";
import { useLang } from "@/components/site/lang";
import { phoneIn, telHref, whatsappHref } from "@/lib/site";

export function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  const { lang, t } = useLang();
  const text = useRef<HTMLParagraphElement>(null);
  const [pending, startTransition] = useTransition();
  useEffect(() => {
    console.error(error);
    // La page a disparu sous le lecteur d'écran : on l'amène à l'explication.
    text.current?.focus({ preventScroll: true });
  }, [error]);

  return (
    <RoadEnd
      road="coupee"
      title={t(["La route", "est coupée"], ["The road", "is closed"])}
      text={
        <p ref={text} tabIndex={-1} className="outline-none">
          {t("Cette page ne s’affiche pas. Le problème vient de notre site, pas de vous. Réessayez, ou", "This page can’t be displayed. The problem is on our side, not yours. Try again, or")}{" "}
          <span className="whitespace-nowrap">{t("appelez-nous", "call us")}</span> {t("si c’est urgent.", "if it’s urgent.")}
        </p>
      }
    >
      <ul className="border-t border-encre/20">
        <li><button type="button" onClick={() => startTransition(retry)} aria-disabled={pending} className={exitRow}>{t("Réessayer", "Try again")} <RotateCw aria-hidden size={20} strokeWidth={1.5} className={pending ? "animate-spin" : ""} /></button></li>
        <li>
          <a href={telHref} className={`${exitRow} nums`}>
            <span><span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}</span> <Phone aria-hidden size={20} strokeWidth={1.5} />
          </a>
        </li>
        <li>
          <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className={exitRow}>
            {t("Écrire sur WhatsApp", "Message us on WhatsApp")} <MessageCircle aria-hidden size={20} strokeWidth={1.5} />
          </a>
        </li>
        <li><Link href="/reservation" className={exitRow}>{t("Réserver un trajet", "Book a ride")} <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
        <li><Link href="/" className={exitRow}>{t("Retour à l’accueil", "Back to the home page")} <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
      </ul>
    </RoadEnd>
  );
}
