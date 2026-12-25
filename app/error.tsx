"use client";

import { ArrowRight, MessageCircle, Phone, RotateCw } from "lucide-react";
import Link from "next/link";
import { useEffect } from "react";
import { exitRow, Horizon } from "@/components/contact/horizon";
import { site, telHref, whatsappHref } from "@/lib/site";

export default function ErrorPage({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <Horizon
      title={["Page", "indisponible"]}
      size="text-[15.5cqw] sm:text-[10.8cqw]"
      text="Le problème vient de notre site. Réessayez dans un instant. Si votre demande est urgente, appelez-nous ou écrivez-nous sur WhatsApp."
    >
      <ul className="border-t border-encre/20">
        <li><button type="button" onClick={() => retry()} className={exitRow}>Réessayer <RotateCw aria-hidden size={20} strokeWidth={1.5} /></button></li>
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
    </Horizon>
  );
}
