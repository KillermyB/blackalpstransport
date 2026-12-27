import { Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { pick, type Lang } from "@/lib/i18n";
import { phoneIn, telHref } from "@/lib/site";
import { DestinationLine } from "./destination-line";

/**
 * Dernier appel avant le pied de page (fond noir continu avec celui-ci).
 * Sans titre, la bande pose sa question et donne la ligne pour y répondre.
 * `call` : la phrase invite à appeler, le téléphone est donc le bouton blanc, à toutes les tailles.
 */
export function CtaBand({
  lang,
  title,
  text = title
    ? pick(lang)("Nous vous répondons avec le prix.", "We reply with the price.")
    : pick(lang)("Indiquez le lieu, nous vous répondons avec le prix.", "Tell us the place, we reply with the price."),
  href = "/reservation",
  action = pick(lang)("Réserver un trajet", "Book a ride"),
  call = false,
}: { lang: Lang; title?: string; text?: string; href?: string; action?: string; call?: boolean }) {
  const t = pick(lang);
  const phone = (
    // Dès que l'en-tête affiche le numéro (40rem), le bouton le répéterait.
    <ButtonLink href={telHref} variant={call ? "snow" : "ghost"} className={`nums ${call ? "" : "sm:hidden"}`}>
      <Phone aria-hidden size={18} strokeWidth={1.5} /> <span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}
    </ButtonLink>
  );
  return (
    <section data-own-actions className="bg-laque text-neige">
      <div className="wrap section-y">
        <div data-reveal>
          <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-start xl:items-end">
            <h2 className="display-xl max-w-[16ch] lg:col-span-7">{title ?? t("Dites-nous où vous allez", "Tell us where you’re going")}</h2>
            <div className="lg:col-span-5 xl:col-start-8">
              <p className="lead max-w-[44ch] text-neige/80">{text}</p>
              {title && (
                <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:grow">
                  {call && phone}
                  <ButtonLink href={href} variant={call ? "ghost" : "snow"}>{action}</ButtonLink>
                  {!call && phone}
                </div>
              )}
            </div>
          </div>
          {!title && <DestinationLine>{phone}</DestinationLine>}
        </div>
      </div>
      <div aria-hidden className="wrap"><div className="border-t border-neige/15" /></div>
    </section>
  );
}
