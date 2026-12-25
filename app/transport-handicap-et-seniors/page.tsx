import { CalendarDays, MessageCircle, Phone } from "lucide-react";
import type { Metadata } from "next";
import { DetailList } from "@/components/service/detail-list";
import { TextLink } from "@/components/service/text-link";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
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

const reasons = [
  { title: "Un rendez-vous médical", text: "À l’hôpital, chez le médecin ou chez le thérapeute. Dites-nous l’heure du rendez-vous et s’il faut prévoir le retour." },
  { title: "La vie de tous les jours", text: "Des courses, une démarche administrative, une visite à un proche." },
  { title: "Les loisirs", text: "Un repas de famille, un concert, une journée à la montagne." },
  { title: "Une sortie de groupe", text: "Pour des seniors qui partent ensemble, le Sprinter accueille jusqu’à 16\u00A0passagers. Nous préparons l’itinéraire et les arrêts avec vous." },
];

export default function HandicapPage() {
  return (
    <div className="text-[1.1875rem] leading-[1.6]">
      <PageHero
        title="Montez à bord sans quitter votre fauteuil"
        lead="Transport de personnes à mobilité réduite (PMR) et de seniors en Valais, dans un véhicule équipé d’une plateforme pour fauteuil roulant."
        photo="pmr-rampe"
        focus="45% 68%"
      >
        <ButtonLink href={booking} variant="snow" className="min-h-14 text-[1.125rem]">Réserver en ligne</ButtonLink>
        <ButtonLink href={telHref} variant="ghost" className="nums min-h-14 text-[1.125rem]">
          <Phone aria-hidden size={20} strokeWidth={1.5} /> {site.phone}
        </ButtonLink>
      </PageHero>

      <section className="bg-neige">
        <div className="wrap section-y">
          <h2 className="display-lg max-w-[18ch]" data-reveal>Deux façons de réserver</h2>
          <div className="mt-10 grid border-t border-encre/20 lg:mt-14 lg:grid-cols-2" data-reveal>
            <div className="border-b border-encre/20 py-10 lg:border-b-0 lg:border-r lg:pr-14">
              <h3 className="text-[1.25rem] font-medium leading-snug">Par téléphone</h3>
              <a
                href={telHref}
                className="nums mt-3 inline-flex min-h-16 items-center whitespace-nowrap text-[clamp(2rem,1.1rem+3.9vw,3.75rem)] font-[380] leading-none tracking-[-0.02em] underline decoration-encre/30 decoration-1 underline-offset-[0.2em] transition-colors duration-200 ease-route [font-stretch:115%] hover:decoration-encre"
              >
                {site.phone}
              </a>
              <p className="mt-5 max-w-[38ch] text-encre/85">
                Appelez-nous si vous préférez expliquer votre situation de vive voix, ou si vous hésitez sur le véhicule.
              </p>
            </div>
            <div className="py-10 lg:pl-14">
              <h3 className="text-[1.25rem] font-medium leading-snug">En ligne</h3>
              <ButtonLink href={booking} variant="black" className="mt-3 min-h-16 px-8 text-[1.1875rem]">
                <CalendarDays aria-hidden size={20} strokeWidth={1.5} /> Choisir une date
              </ButtonLink>
              <p className="mt-5 max-w-[38ch] text-encre/85">
                Le Sprinter adapté est déjà sélectionné. Vous indiquez le trajet, l’heure et le nombre de fauteuils, puis nous vous
                répondons avec le prix et la confirmation.
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-givre">
        <div className="wrap section-y grid items-center gap-x-20 gap-y-12 lg:grid-cols-2">
          <Photo
            name="pmr-lateral"
            sizes="(max-width: 1023px) 100vw, 46vw"
            className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:aspect-[4/5]"
            focus="50% 62%"
          />
          <div data-reveal>
            <h2 className="display-lg max-w-[15ch]">Comment monter à bord</h2>
            <h3 className="display-md mt-10">À l’arrière, la plateforme</h3>
            <p className="mt-3 max-w-[46ch] text-encre/85">
              Elle est homologuée pour les fauteuils roulants. Elle descend jusqu’au sol, vous vous y placez avec votre fauteuil, puis elle
              monte au niveau du plancher.
            </p>
            <h3 className="display-md mt-10">Sur le côté, la porte avec marchepied</h3>
            <p className="mt-3 max-w-[46ch] text-encre/85">
              Pour les personnes qui marchent, avec ou sans aide, et pour celles qui les accompagnent. Le marchepied rend la montée moins
              haute.
            </p>
            <p className="mt-10 max-w-[46ch] border-t border-encre/20 pt-6 font-medium">
              Prenez le temps qu’il vous faut pour monter et vous installer. Le chauffeur est là pour vous aider.
            </p>
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y">
          <div className="grid gap-x-20 gap-y-12 lg:grid-cols-[7fr_5fr]">
            <div>
              <h2 className="display-lg" data-reveal>Rendez-vous médicaux, courses et sorties</h2>
              <ul className="mt-10 space-y-9" data-reveal>
                {reasons.map((r) => (
                  <li key={r.title}>
                    <h3 className="display-md">{r.title}</h3>
                    <p className="mt-2 max-w-[50ch] text-encre/85">{r.text}</p>
                  </li>
                ))}
              </ul>
              <TextLink href="/voyage-et-loisirs" className="mt-8">Voir les sorties et les loisirs</TextLink>
            </div>
            <Photo
              name="pmr-exterieur"
              sizes="(max-width: 1023px) 100vw, 40vw"
              className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:aspect-auto lg:min-h-[36rem]"
              focus="55% 62%"
            />
          </div>
        </div>
      </section>

      <section className="bg-givre">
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
