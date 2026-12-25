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
        <div data-reveal className="grid items-end gap-8 lg:grid-cols-[1fr_auto]">
          <div>
            <h2 className="display-lg max-w-[20ch]">{title}</h2>
            <p className="lead mt-5 max-w-[48ch] text-neige/80">{text}</p>
          </div>
          <div className="flex flex-wrap gap-3 max-sm:[&>*]:grow">
            <ButtonLink href={href} variant="snow">{action}</ButtonLink>
            <ButtonLink href={telHref} variant="ghost" className="nums">
              <Phone aria-hidden size={18} strokeWidth={1.5} /> {site.phone}
            </ButtonLink>
          </div>
        </div>
      </div>
    </section>
  );
}
