import { MessageCircle } from "lucide-react";
import type { Metadata } from "next";
import { Boarding } from "@/components/access/boarding";
import { AccessHero } from "@/components/access/hero";
import { Outings } from "@/components/access/outings";
import { DetailList } from "@/components/service/detail-list";
import { CtaBand } from "@/components/site/cta-band";
import { ButtonLink } from "@/components/ui/button";
import { site, telHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Transport PMR et seniors en Valais",
  description:
    "Transport de personnes en fauteuil roulant et de seniors en Valais. Véhicule à plateforme homologuée, pour un rendez-vous médical ou une sortie.",
  alternates: { canonical: "/transport-handicap-et-seniors" },
};

const booking = "/reservation?vehicule=pmr";

/** Les mêmes questions que la liste affichée, prêtes à compléter. */
const whatsappMessage = [
  "Bonjour, je souhaite réserver un transport adapté.",
  "",
  "Date et heure\u00A0: ",
  "Départ\u00A0: ",
  "Arrivée\u00A0: ",
  "Fauteuil (manuel ou électrique)\u00A0: ",
  "Reste dans le fauteuil pendant le trajet (oui ou non)\u00A0: ",
  "Accompagnant (oui ou non)\u00A0: ",
  "Étage ou entrée à utiliser\u00A0: ",
].join("\n");

export default function HandicapPage() {
  return (
    <div className="text-[1.1875rem] leading-[1.6]">
      <AccessHero booking={booking} />
      <Boarding />
      <Outings />

      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-20 gap-y-10 lg:grid-cols-[5fr_7fr]">
          <div>
            <h2 className="display-lg max-w-[14ch]" data-reveal>Précisions utiles pour le trajet</h2>
            <p className="mt-6 max-w-[38ch] text-encre/85">
              Ces réponses nous aident à préparer le trajet. S’il vous en manque une, envoyez quand même votre demande&nbsp;: nous en
              parlerons avec vous.
            </p>
            <ButtonLink href={whatsappHref(whatsappMessage)} variant="outline" className="mt-8 min-h-14 max-w-full text-[1.0625rem] max-sm:whitespace-normal max-sm:py-3">
              <MessageCircle aria-hidden size={20} strokeWidth={1.5} className="shrink-0" /> Répondre par WhatsApp
            </ButtonLink>
            <p className="mt-3 max-w-[38ch] text-[1.0625rem] text-granit">WhatsApp s’ouvre avec les questions déjà écrites. Il vous reste à les compléter.</p>
            <p className="mt-8 max-w-[38ch] text-encre/85">
              Appelez-nous si vous préférez expliquer votre situation de vive voix, ou si vous hésitez sur le véhicule&nbsp;:{" "}
              <a href={telHref} className="nums -my-2 inline-block whitespace-nowrap py-2 font-medium underline decoration-current/40 underline-offset-[6px] hover:decoration-current">
                {site.phone}
              </a>
            </p>
          </div>
          <DetailList
            large
            items={[
              { term: "Le fauteuil", text: "Manuel ou électrique, et ses dimensions s’il est large ou lourd." },
              { term: "Le transfert", text: "Si vous restez dans votre fauteuil pendant le trajet, ou si vous préférez passer sur un siège." },
              { term: "L’accompagnant", text: "Si une personne voyage avec vous, ou vous attend à l’arrivée." },
              { term: "Le lieu", text: "L’étage, l’entrée à utiliser, la présence d’un ascenseur ou de marches." },
              { term: "L’horaire", text: "L’heure de votre rendez-vous, et celle du retour si vous la connaissez." },
            ]}
          />
        </div>
      </section>

      <CtaBand
        title="Réservez un transport adapté"
        text="Pour vous ou pour un proche, appelez-nous ou envoyez votre demande en ligne. Nous vous répondons avec le prix et la confirmation."
        href={booking}
        action="Réserver le Sprinter adapté"
      />
    </div>
  );
}
