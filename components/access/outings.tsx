import { Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { site, telHref } from "@/lib/site";

/** Dernier appel de la page, à la place de la bande commune : où aller, et le Sprinter adapté qui sort de la nuit. */
export function Outings({ booking }: { booking: string }) {
  return (
    <section aria-labelledby="sorties-titre" data-own-actions className="overflow-hidden bg-laque text-neige">
      <div className="access-end">
        <Photo name="pmr-exterieur" sizes="(max-width: 1023px) 100vw, 54vw" className="access-road aspect-[5/4] sm:aspect-[16/10] short:max-lg:aspect-[2/1] lg:aspect-auto" focus="50% 62%" />
        <div className="wrap relative pb-16 lg:py-16">
          <div data-reveal className="lg:w-[46%]">
            <h2 id="sorties-titre" className="display-xl lg:whitespace-nowrap">Où <span className="inline-block">allons-nous&nbsp;?</span></h2>
            <p className="display-md mt-6 max-w-[26ch] lg:mt-8">
              Un rendez-vous médical, des courses, un concert, un repas de famille.
            </p>
            <p className="lead mt-6 max-w-[34ch] text-neige/80">Nous vérifions la disponibilité et vous donnons le prix.</p>
            <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:grow">
              <ButtonLink href={booking} variant="snow" className="min-h-16 text-[1.125rem]!">Réserver le Sprinter adapté</ButtonLink>
              <ButtonLink href={telHref} variant="ghost" className="nums min-h-16 text-[1.125rem]! lg:hidden">
                <Phone aria-hidden size={20} strokeWidth={1.5} /> <span className="sr-only">Appeler le </span>{site.phone}
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
      <div aria-hidden className="wrap"><div className="border-t border-neige/15" /></div>
    </section>
  );
}
