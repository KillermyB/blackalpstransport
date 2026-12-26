import type { Metadata } from "next";
import { ArrowRight, Phone } from "lucide-react";
import Link from "next/link";
import { exitRow, RoadEnd } from "@/components/story/road-end";
import { site, telHref } from "@/lib/site";

/** `openGraph` remplace celui du site en entier : sans lui, l'adresse partagée serait celle, interne, de cette page. */
export const metadata: Metadata = {
  title: "Page introuvable",
  description: "Cette page n’existe pas, ou elle a changé d’adresse.",
  openGraph: { type: "website", locale: "fr_CH", siteName: site.name, url: "/" },
};

export default function NotFound() {
  return (
    <RoadEnd
      road="fin"
      title={["La route", "s’arrête ici"]}
      text={
        <>
          <p>Cette page n’existe pas, ou elle a changé d’adresse.</p>
          <p className="mt-3 text-granit">À Täsch aussi, les voitures s’arrêtent&nbsp;: la suite vers Zermatt se fait en train. Ici, trois chemins restent ouverts.</p>
        </>
      }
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
    </RoadEnd>
  );
}
