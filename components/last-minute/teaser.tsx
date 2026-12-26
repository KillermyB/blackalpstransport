import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { Photo } from "@/components/ui/photo";
import "./teaser.css";

/** Bande de l'accueil : le plafond étoilé de la Classe V sort peu à peu du noir, un seul lien. */
export function LastMinuteTeaser() {
  return (
    <section aria-label="Last Minute" className="bg-laque text-neige">
      <Link href="/last-minute" className="lmt">
        <span className="lmt-sky">
          <Photo name="v-ciel-bleu" alt="" focus="50% var(--focus-y)" sizes="(max-width: 767px) 150vw, 80vw" className="h-full w-full" />
        </span>
        <span className="wrap lmt-body">
          <span className="lmt-name">Last Minute</span>
          <span className="lmt-text">
            <span>Jusqu’à 50&nbsp;% de réduction sur une sélection de trajets privés.</span>
            <span className="lmt-go">
              Comment ça marche <ArrowRight aria-hidden size={20} strokeWidth={1.5} />
            </span>
          </span>
        </span>
      </Link>
    </section>
  );
}
