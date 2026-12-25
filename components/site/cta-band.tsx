import { Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { site, telHref } from "@/lib/site";
import { DestinationLine } from "./destination-line";

/**
 * Dernier appel avant le pied de page (fond noir continu avec celui-ci).
 * Sans titre, la bande pose sa question et donne la ligne pour y répondre.
 */
export function CtaBand({
  title,
  text = title
    ? "Envoyez votre demande avec la date et le lieu. Nous vérifions la disponibilité et vous donnons le prix."
    : "Commencez par le lieu. La date et le véhicule viennent ensuite, puis nous vérifions la disponibilité et vous donnons le prix.",
  href = "/reservation",
  action = "Réserver un trajet",
}: { title?: string; text?: string; href?: string; action?: string }) {
  const phone = (
    <ButtonLink href={telHref} variant="ghost" className="nums">
      <Phone aria-hidden size={18} strokeWidth={1.5} /> <span className="sr-only">Appeler le </span>{site.phone}
    </ButtonLink>
  );
  return (
    <section data-own-actions className="bg-laque text-neige">
      <div className="wrap section-y">
        <div data-reveal>
          <div className="grid grid-cols-1 gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-start xl:items-end">
            <h2 className="display-xl max-w-[16ch] lg:col-span-7">{title ?? "Dites-nous où vous allez"}</h2>
            <div className="lg:col-span-5 xl:col-start-8">
              <p className="lead max-w-[44ch] text-neige/80">{text}</p>
              {title && (
                <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:grow lg:max-xl:[&>*]:px-4">
                  <ButtonLink href={href} variant="snow">{action}</ButtonLink>
                  {phone}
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
