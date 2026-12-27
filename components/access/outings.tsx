import { Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { pick, type Lang } from "@/lib/i18n";
import { phoneIn, telHref } from "@/lib/site";

/** Dernier appel de la page, à la place de la bande commune : où aller, et le Sprinter adapté qui sort de la nuit. */
export function Outings({ lang, booking }: { lang: Lang; booking: string }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="sorties-titre" data-own-actions className="overflow-hidden bg-laque text-neige">
      <div className="access-end">
        <Photo lang={lang} name="pmr-exterieur" sizes="(max-width: 1023px) 100vw, 54vw" className="access-road aspect-[5/4] sm:aspect-[16/10] short:max-lg:aspect-[2/1] lg:aspect-auto" focus="50% 62%" />
        <div className="wrap relative pb-16 lg:py-16">
          <div data-reveal className="lg:w-[46%]">
            <h2 id="sorties-titre" className="display-xl lg:whitespace-nowrap">{t("Où", "Where")} <span className="inline-block">{t("allons-nous\u00A0?", "shall we go?")}</span></h2>
            <p className="display-md mt-6 max-w-[26ch] lg:mt-8">
              {t("Un rendez-vous médical, des courses, un concert, un repas de famille.", "A medical appointment, some shopping, a concert, a family meal.")}
            </p>
            <p className="lead mt-6 max-w-[34ch] text-neige/80">{t("Nous vous répondons avec le prix.", "We reply with the price.")}</p>
            <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:grow">
              <ButtonLink href={booking} variant="snow" className="min-h-16 text-[1.125rem]!">{t("Réserver le Sprinter adapté", "Book the adapted Sprinter")}</ButtonLink>
              <ButtonLink href={telHref} variant="ghost" className="nums min-h-16 text-[1.125rem]! lg:hidden">
                <Phone aria-hidden size={20} strokeWidth={1.5} /> <span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden className="wrap"><div className="border-t border-neige/15" /></div>
    </section>
  );
}
