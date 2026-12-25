import { ArrowUpRight } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { site } from "@/lib/site";

/** Les offres vivent vingt-quatre heures. À droite, la Classe V sort déjà de l'image. */
export function Stories() {
  return (
    <section aria-labelledby="lm-stories" className="lm-offer bg-laque text-neige">
      <figure className="lm-leaving">
        <Photo name="v-automne-profil" focus="var(--focus)" quality={82} sizes="(max-width: 1023px) 100vw, 50vw" className="h-full w-full" />
        <span aria-hidden className="lm-leaving-scrim" />
      </figure>
      <div className="wrap lm-offer-body">
        <h2 id="lm-stories" className="lm-day">24&nbsp;heures</h2>
        <p className="lead mt-4 max-w-[32ch] text-neige/80">
          Chaque offre paraît en story Instagram, puis disparaît le lendemain.
        </p>
        <ButtonLink href={site.instagram} variant="ghost" className="mt-8">
          Suivre {site.instagramHandle} <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
        </ButtonLink>
      </div>
    </section>
  );
}
