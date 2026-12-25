import type { Metadata } from "next";
import { ArrowRight, Phone } from "lucide-react";
import Link from "next/link";
import { exitRow, Horizon } from "@/components/contact/horizon";
import { site, telHref } from "@/lib/site";

export const metadata: Metadata = { title: "Page introuvable" };

export default function NotFound() {
  return (
    <Horizon
      title={["Page", "introuvable"]}
      size="text-[16.5cqw] sm:text-[11.6cqw]"
      text="La page a changé d’adresse ou n’existe pas."
    >
      <nav aria-label="Pages utiles">
        <ul className="border-t border-encre/20">
          <li><Link href="/" className={exitRow}>Retour à l’accueil <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
          <li><Link href="/reservation" className={exitRow}>Réserver un trajet <ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link></li>
          <li>
            <a href={telHref} className={`${exitRow} nums`}>
              <span><span className="sr-only">Appeler le </span>{site.phone}</span> <Phone aria-hidden size={20} strokeWidth={1.5} />
            </a>
          </li>
        </ul>
      </nav>
    </Horizon>
  );
}
