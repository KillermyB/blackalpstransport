import { CalendarDays } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { site, telHref } from "@/lib/site";

/**
 * L'inverse de l'accueil : la crête du logo est une montagne de neige sous un ciel noir.
 * Sur ordinateur, la photo de la plateforme tient toute la hauteur, à droite.
 */
export function AccessHero({ booking }: { booking: string }) {
  return (
    <section className="access-cover relative flex flex-col overflow-hidden bg-neige">
      <div aria-hidden className="bg-laque pt-28 text-neige">
        <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="access-peak -mb-px block w-full lg:w-[62%]">
          <path d={`${RIDGE_LINE} L1200,221 L0,221 Z`} fill="currentColor" />
        </svg>
      </div>

      <div className="wrap flex grow flex-col pt-5 lg:pb-10 lg:pt-5">
        <h1 className="access-title -ml-[0.04em]">
          <span className="block">Montez à bord </span>
          <span className="block">sans quitter </span>
          <span className="block">votre fauteuil</span>
        </h1>
        <div className="mt-6 grid grid-cols-1 gap-x-12 gap-y-6 lg:mt-auto lg:w-[54%] lg:pt-6 xl:grid-cols-[1fr_auto]">
          <p className="max-w-[34ch] text-encre/85">
            Transport de personnes à mobilité réduite (PMR) et de seniors en Valais, dans un véhicule équipé d’une plateforme pour
            fauteuil roulant.
          </p>
          <div>
            <h2 className="sr-only">Pour réserver</h2>
            <a
              href={telHref}
              className="nums -mt-2 flex min-h-14 w-fit items-center whitespace-nowrap text-[min(clamp(2.125rem,1.7rem+1.9vw,2.875rem),12vw)] font-[400] leading-none tracking-[-0.02em] underline decoration-encre/40 decoration-1 underline-offset-[0.18em] transition-colors duration-200 ease-route [font-stretch:115%] hover:decoration-encre"
            >
              <span className="sr-only">Appeler le </span>{site.phone}
            </a>
            <ButtonLink href={booking} variant="black" className="mt-3 min-h-16 w-full px-6 text-[1.1875rem]!">
              <CalendarDays aria-hidden size={20} strokeWidth={1.5} /> Réserver en ligne
            </ButtonLink>
          </div>
        </div>
      </div>

      <figure className="mt-10 lg:absolute lg:inset-y-0 lg:right-0 lg:mt-0 lg:w-[38%]">
        <Photo
          name="pmr-rampe"
          priority
          quality={82}
          sizes="(max-width: 1023px) 100vw, 46vw"
          className="aspect-[4/5] sm:aspect-[5/4] lg:aspect-auto lg:h-full"
          focus="38% 60%"
        />
        <figcaption className="small wrap mt-3 pb-6 text-granit lg:sr-only">
          Sprinter adapté, portes arrière ouvertes et plateforme abaissée.
        </figcaption>
      </figure>
    </section>
  );
}
