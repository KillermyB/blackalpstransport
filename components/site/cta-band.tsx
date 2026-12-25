import { Phone } from "lucide-react";
import { ButtonLink } from "@/components/ui/button";
import { site, telHref } from "@/lib/site";

/** Dernier appel avant le pied de page (fond noir continu avec celui-ci). */
export function CtaBand({
  title = "Dites-nous où vous allez",
  text = "Envoyez votre demande avec la date et le lieu. Nous vous répondons avec le prix et la confirmation du trajet.",
  href = "/reservation",
  action = "Réserver un trajet",
}: { title?: string; text?: string; href?: string; action?: string }) {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap section-y">
        <div data-reveal className="grid gap-x-12 gap-y-6 lg:grid-cols-12 lg:items-end">
          <h2 className="display-xl max-w-[16ch] lg:col-span-7">{title}</h2>
          <div className="lg:col-span-5 xl:col-start-8">
            <p className="lead max-w-[44ch] text-neige/80">{text}</p>
            <div className="mt-8 flex flex-wrap gap-3 max-sm:[&>*]:grow">
              <ButtonLink href={href} variant="snow">{action}</ButtonLink>
              <ButtonLink href={telHref} variant="ghost" className="nums">
                <Phone aria-hidden size={18} strokeWidth={1.5} /> <span className="sr-only">Appeler le </span>{site.phone}
              </ButtonLink>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
