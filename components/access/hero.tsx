import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { pick, type Lang } from "@/lib/i18n";
import { phoneIn, telHref } from "@/lib/site";

/**
 * L'inverse de l'accueil : la crête du logo est une montagne de neige sous un ciel noir.
 * Sur ordinateur, la même crête coiffe la page et la photo : son plus haut sommet est au-dessus de la plateforme.
 */
export function AccessHero({ lang, booking }: { lang: Lang; booking: string }) {
  const t = pick(lang);
  return (
    <section className="access-cover relative flex flex-col overflow-hidden bg-neige">
      <div aria-hidden className="access-sky relative z-1">
        <svg viewBox="0 0 1200 220" preserveAspectRatio="none" className="access-peak -mt-px block w-full text-laque">
          <path d={`${RIDGE_LINE} V-1 H0 Z`} fill="currentColor" />
        </svg>
      </div>

      <div className="wrap flex grow flex-col pt-4 lg:pb-10">
        <h1 className="access-title -ml-[0.04em]">
          <span className="block">{t("Montez à bord", "Get on board")} </span>
          <span className="block">{t("sans quitter", "without leaving")} </span>
          <span className="block">{t("votre fauteuil", "your wheelchair")}</span>
        </h1>
        <div className="mt-6 grid grid-cols-1 gap-x-10 gap-y-6 lg:mt-auto lg:w-[55%] lg:pt-6 min-[72rem]:grid-cols-[minmax(0,1fr)_auto]">
          <p className="max-w-[34ch] text-encre/85">
            {t(
              "Transport de personnes à mobilité réduite (PMR) et de seniors, à\u00A0Sion, à\u00A0Sierre et dans tout le\u00A0Valais.",
              "Transport for seniors and people with reduced mobility, in\u00A0Sion, in\u00A0Sierre and all over\u00A0Valais.",
            )}
          </p>
          <div>
            <h2 className="sr-only">{t("Pour réserver", "To book")}</h2>
            <a
              href={telHref}
              className="nums -mt-2 flex min-h-14 w-fit items-center whitespace-nowrap text-[min(clamp(2.125rem,1.7rem+1.9vw,2.875rem),12vw)] font-[400] leading-none tracking-[-0.02em] underline decoration-encre/40 decoration-1 underline-offset-[0.18em] transition-colors duration-200 ease-route [font-stretch:115%] hover:decoration-encre"
            >
              <span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}
            </a>
            <ButtonLink href={booking} variant="black" className="mt-3 min-h-16 w-full px-6 sm:max-lg:w-80 text-[1.1875rem]!">
              {t("Réserver en ligne", "Book online")}
            </ButtonLink>
          </div>
        </div>
      </div>

      <div className="access-photo mt-10 lg:mt-0">
        <Photo lang={lang}
          name="pmr-rampe"
          priority
          quality={82}
          sizes="(max-width: 1023px) 100vw, 46vw"
          className="aspect-[8/9] sm:aspect-[16/10] short:max-lg:aspect-[2/1] lg:aspect-auto lg:h-full"
          focus="38% 68%"
        />
      </div>
    </section>
  );
}
