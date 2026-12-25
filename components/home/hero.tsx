import { ButtonLink } from "@/components/ui/button";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { HeroBooking } from "./hero-booking";
import { Seasons } from "./seasons";
import "./hero.css";

/**
 * Quatre photos réelles, une par saison, coupées par la crête du logo.
 * Le titre est posé dans la montagne noire.
 */
export function Hero() {
  return (
    <section className="hero relative flex flex-col overflow-hidden bg-laque text-neige">
      <div className="hero-photos relative flex-1">
        <Seasons />
        <div className="hero-ridge pointer-events-none absolute inset-x-0" aria-hidden="true">
          <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="block h-full w-full overflow-visible">
            <path d={`${RIDGE_LINE} L1200,224 L0,224 Z`} fill="var(--color-laque)" />
          </svg>
          <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="hero-ridge-line absolute inset-0 h-full w-full overflow-visible" fill="none">
            <path d={RIDGE_LINE} stroke="var(--color-neige)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
      </div>

      <div className="hero-text wrap relative pb-10">
        <h1 className="display-xl max-w-[30ch] lg:text-[clamp(3rem,min(1.2rem+3.9vw,7.8svh),4.75rem)]">Votre chauffeur privé en&nbsp;Valais, en toute saison</h1>
        <p className="lead mt-4 max-w-[62ch] text-neige/80">
          Une entreprise familiale et une flotte Mercedes, de la berline au minibus de seize places. Au départ du Valais, dans toute la Suisse et à l’étranger.
        </p>
        <div className="mt-7 hidden lg:block"><HeroBooking /></div>
        <div className="mt-6 flex flex-wrap gap-3 max-sm:[&>*]:grow lg:hidden">
          <ButtonLink href="/reservation" variant="snow" className="max-xs:px-5">Réserver un trajet</ButtonLink>
          <ButtonLink href="/flotte" variant="ghost" className="max-xs:px-5">Voir la flotte</ButtonLink>
        </div>
      </div>
    </section>
  );
}
