import { CalendarDays } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { site, telHref } from "@/lib/site";

/**
 * L'inverse de l'accueil : la crête du logo est une montagne de neige sous un ciel noir.
 * Le ciel porte le menu, la page claire commence à la crête.
 */
export function AccessHero({ booking }: { booking: string }) {
  return (
    <section className="overflow-hidden bg-neige">
      <div aria-hidden className="bg-laque pt-[7rem] text-neige lg:pt-[7.75rem]">
        <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="-mb-px block h-14 w-full sm:h-20 lg:h-24">
          <path d={`${RIDGE_LINE} L1200,221 L0,221 Z`} fill="currentColor" />
        </svg>
      </div>

      <div className="wrap pt-5 lg:pt-4">
        <h1 className="display-xl max-w-[26ch] lg:max-w-none lg:whitespace-nowrap lg:text-[min(4.25vw,3.8rem)]">Montez à bord sans quitter votre fauteuil</h1>
        <div className="mt-5 grid gap-x-16 gap-y-10 lg:mt-9 lg:grid-cols-[5fr_7fr]">
          <div>
            <p className="max-w-[40ch] text-encre/85">
              Transport de personnes à mobilité réduite (PMR) et de seniors en Valais, dans un véhicule équipé d’une plateforme pour
              fauteuil roulant.
            </p>
            <h2 className="mt-7 font-medium">Pour réserver</h2>
            <a
              href={telHref}
              className="nums mt-1 flex min-h-14 w-fit items-center whitespace-nowrap text-[clamp(2.125rem,1.7rem+1.9vw,3.25rem)] font-[400] leading-none tracking-[-0.02em] underline decoration-encre/40 decoration-1 underline-offset-[0.18em] transition-colors duration-200 ease-route [font-stretch:115%] hover:decoration-encre"
            >
              {site.phone}
            </a>
            <ButtonLink href={booking} variant="black" className="mt-5 min-h-16 px-8 text-[1.1875rem]! max-sm:w-full">
              <CalendarDays aria-hidden size={20} strokeWidth={1.5} /> Réserver en ligne
            </ButtonLink>
            <p className="mt-4 max-w-[36ch] text-[1.0625rem] text-granit max-sm:hidden">
              Le Sprinter adapté est déjà sélectionné. Vous indiquez le trajet, l’heure et le nombre de fauteuils.
            </p>
          </div>
          <Photo
            name="pmr-rampe"
            priority
            quality={82}
            sizes="(max-width: 1023px) 100vw, 62vw"
            className="aspect-[4/5] max-lg:-mx-[clamp(1.25rem,4vw,4rem)] sm:aspect-[5/4] lg:-mr-[calc(max(0px,(100vw-88rem)/2)+clamp(1.25rem,4vw,4rem))] lg:aspect-auto lg:min-h-[44rem] lg:rounded-l-card"
            focus="50% 66%"
          />
        </div>
      </div>
    </section>
  );
}
