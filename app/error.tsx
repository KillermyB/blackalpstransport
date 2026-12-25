"use client";

import { ArrowRight, MessageCircle, Phone, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useTransition } from "react";
import { exitRow, RoadEnd } from "@/components/story/road-end";
import { site, telHref, whatsappHref } from "@/lib/site";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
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
      title={["La route", "est coupée"]}
      text={
        <p ref={text} tabIndex={-1} className="outline-none">
          Cette page ne s’affiche pas. Le problème vient de notre site, pas de vous. Réessayez, ou{" "}
          <span className="whitespace-nowrap">appelez-nous</span> si c’est urgent.
        </p>
      }
    >
      <ul className="border-t border-encre/20">
        <li><button type="button" onClick={() => startTransition(retry)} aria-disabled={pending} className={exitRow}>Réessayer <RotateCw aria-hidden size={20} strokeWidth={1.5} className={pending ? "animate-spin" : ""} /></button></li>
        <li>
          <a href={telHref} className={`${exitRow} nums`}>
            <span><span className="sr-only">Appeler le </span>{site.phone}</span> <Phone aria-hidden size={20} strokeWidth={1.5} />
          </a>
        </li>
        <li>
          <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" className={exitRow}>
            Écrire sur WhatsApp <MessageCircle aria-hidden size={20} strokeWidth={1.5} />
          </a>
        </li>
        <li><Link href="/reservation" className={exitRow}>Réserver un trajet <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
        <li><Link href="/" className={exitRow}>Retour à l’accueil <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
      </ul>
    </RoadEnd>
  );
}
