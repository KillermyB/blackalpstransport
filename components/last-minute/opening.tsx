import { ArrowUpRight } from "lucide-react";
import { ToMessage } from "@/components/last-minute/to-message";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";
import "./last-minute.css";

/** Ouverture : la porte de la Classe V coulisse, les places sont libres, le nom prend toute la largeur. */
export function LastMinuteOpening({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section className="lm-open bg-laque text-neige">
      <div className="lm-door">
        <Photo lang={lang}
          name="v-ciel-bleu"
          focus="var(--focus)"
          quality={82}
          priority
          sizes="(max-width: 767px) 118vw, 64vw"
          className="h-full w-full"
        />
        <span aria-hidden className="lm-door-scrim" />
      </div>
      <div className="wrap lm-open-body">
        <h1 className="lm-heading">
          <span className="lm-name">Last <span className="lm-name-end">Minute</span></span>{" "}
          <span className="lm-sub display-md">{t("Trajets privés de dernière minute en Valais", "Last-minute private rides in Valais")}</span>
        </h1>
        <div className="lm-foot">
          <p className="lm-lead lead">
            {t(
              "Jusqu’à 50\u00A0% de réduction sur une sélection de trajets. Le jour et l’heure de départ sont déjà fixés.",
              "Up to 50% off a selection of rides. The day and the departure time are already set.",
            )}
          </p>
          <div className="lm-actions">
            <ButtonLink href={site.instagram} variant="snow">
              {t("Voir les offres sur Instagram", "See the offers on Instagram")} <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
            </ButtonLink>
            <ToMessage>{t("Réserver une offre", "Book an offer")}</ToMessage>
          </div>
        </div>
      </div>
    </section>
  );
}
