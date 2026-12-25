import { ArrowUpRight } from "lucide-react";
import { offerHref } from "@/components/last-minute/message";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { site } from "@/lib/site";
import "./last-minute.css";

/** Ouverture : la porte de la Classe V coulisse, les places sont libres, le nom prend toute la largeur. */
export function LastMinuteOpening() {
  return (
    <section className="lm-open bg-laque text-neige">
      <div className="lm-door">
        <Photo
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
          <span className="lm-sub display-md">Trajets privés de dernière minute en Valais</span>
        </h1>
        <div className="lm-foot">
          <p className="lm-lead lead">
            Jusqu’à 50&nbsp;% de réduction sur une sélection de trajets. Le jour et l’heure de départ sont déjà fixés.
          </p>
          <div className="lm-actions">
            <ButtonLink href={site.instagram} variant="snow">
              Voir les offres sur Instagram <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
            </ButtonLink>
            <ButtonLink href={offerHref()} variant="ghost">Écrire sur WhatsApp</ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
