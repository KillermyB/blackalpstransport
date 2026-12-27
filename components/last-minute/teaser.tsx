import { ArrowRight } from "lucide-react";
import Link from "@/components/ui/link";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import "./teaser.css";

/** Bande de l'accueil : le plafond étoilé de la Classe V sort peu à peu du noir, un seul lien. */
export function LastMinuteTeaser({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-label="Last Minute" className="bg-laque text-neige">
      <Link href="/last-minute" className="lmt">
        <span className="lmt-sky">
          <Photo lang={lang} name="v-ciel-bleu" alt="" focus="50% var(--focus-y)" sizes="(max-width: 767px) 150vw, 80vw" className="h-full w-full" />
        </span>
        <span className="wrap lmt-body">
          <span className="lmt-name">Last Minute</span>
          <span className="lmt-text">
            <span>{t("Jusqu’à 50\u00A0% de réduction sur une sélection de trajets privés.", "Up to 50% off a selection of private rides.")}</span>
            <span className="lmt-go">
              {t("Comment ça marche", "How it works")} <ArrowRight aria-hidden size={20} strokeWidth={1.5} />
            </span>
          </span>
        </span>
      </Link>
    </section>
  );
}
