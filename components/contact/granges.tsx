import { ArrowUpRight } from "lucide-react";
import { Photo } from "@/components/ui/photo";
import { site } from "@/lib/site";

/** Même marge que `wrap`, pour du texte posé dans une grille qui va jusqu’au bord. */
const edge = "px-[calc(max(0px,(100vw-88rem)/2)+clamp(1.25rem,4vw,4rem))]";

/** La grande photo sort de la page à droite et remonte dans le noir de l'ouverture. */
export function Granges() {
  return (
    <section className="bg-neige">
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,66vw)] lg:grid-rows-[1fr_auto]">
        <figure className="contents">
          <Photo
            name="v-montagnes"
            focus="50% 66%"
            sizes="(max-width: 1023px) 100vw, 66vw"
            className="aspect-[4/5] sm:aspect-[5/4] lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:-mt-52 lg:aspect-square xl:aspect-[8/7] lg:rounded-l-card"
          />
          <figcaption className={`small mt-3 max-w-[56ch] text-balance text-granit ${edge} lg:col-start-1 lg:row-start-2 lg:mt-10 lg:max-w-none lg:pr-10`}>
            Mercedes Classe&nbsp;V sur un chemin, la vallée du Rhône en fond.
          </figcaption>
        </figure>
        <div data-reveal className={`pt-14 ${edge} lg:col-start-1 lg:row-start-1 lg:pr-10 lg:pt-[4.5rem]`}>
          <h2 className="display-lg">Nous sommes à Granges</h2>
          <p className="mt-5 max-w-[36ch] text-granit">
            Le village est dans la plaine du Rhône, entre Sierre et Sion. Nous roulons en Valais, dans toute la Suisse et
            à l’étranger.
          </p>
          <a
            href={site.maps}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 hover:decoration-current"
          >
            Voir l’adresse sur Google Maps <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
          </a>
        </div>
      </div>
    </section>
  );
}
