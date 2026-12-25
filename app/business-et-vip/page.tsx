import type { Metadata } from "next";
import { TextLink } from "@/components/service/text-link";
import { TripLine } from "@/components/service/trip-line";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";

export const metadata: Metadata = {
  title: "Chauffeur business et VIP en Valais",
  description:
    "Chauffeur privé pour vos déplacements d’affaires\u00A0: rendez-vous, séminaires, accueil de clients, en Valais et dans toute la Suisse.",
  alternates: { canonical: "/business-et-vip" },
};

const guests = [
  { who: "Un à trois invités", what: "La Classe S, pour un trajet confortable jusqu’à votre bureau ou à l’hôtel." },
  { who: "Une équipe", what: "La Classe V, jusqu’à 7\u00A0passagers, pour continuer la discussion en route." },
  { who: "Un séminaire", what: "Le Sprinter, jusqu’à 16\u00A0passagers, entre la gare, la salle et le restaurant." },
];

export default function BusinessPage() {
  return (
    <>
      <PageHero
        title={"Chauffeur privé pour vos déplacements d’affaires"}
        lead={"Un rendez-vous à Genève, une réunion en station, un partenaire à accueillir\u00A0: nous préparons le trajet avec vous, en Valais et dans toute la Suisse."}
        photo="s-aviation"
        focus="45% 78%"
      >
        <ButtonLink href="/reservation?vehicule=classe-s" variant="snow">Réserver la Classe S</ButtonLink>
        <ButtonLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" variant="ghost">Demander une mise à disposition</ButtonLink>
      </PageHero>

      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-20 gap-y-12 lg:grid-cols-[5fr_6fr]">
          <Photo
            name="s-interieur-arriere"
            sizes="(max-width: 1023px) 100vw, 42vw"
            className="aspect-[4/5] rounded-card sm:aspect-square lg:aspect-[3/4]"
            focus="50% 62%"
          />
          <div className="flex flex-col lg:py-6">
            <h2 className="display-lg max-w-[17ch]" data-reveal>Travailler ou se reposer en Classe S</h2>
            <p className="lead mt-6 max-w-[46ch]">
              Sièges en cuir clair et écrans à l’arrière&nbsp;: vous pouvez relire un dossier, passer un appel ou simplement vous reposer
              jusqu’à l’arrivée.
            </p>
            <div className="mt-12 space-y-8 lg:mt-auto lg:pt-16" data-reveal>
              <div>
                <h3 className="display-md">La discrétion</h3>
                <p className="mt-2 max-w-[52ch] text-granit">
                  Vos conversations, vos invités et vos déplacements restent confidentiels. Cela fait partie du métier de chauffeur.
                </p>
              </div>
              <div>
                <h3 className="display-md">La préparation du trajet</h3>
                <p className="mt-2 max-w-[52ch] text-granit">
                  Adresse exacte, entrée à utiliser, état de la route, marge pour le trafic&nbsp;: nous voyons ces détails avant de venir vous
                  chercher.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-laque text-neige">
        <div className="wrap section-y">
          <div className="max-w-[60ch]" data-reveal>
            <h2 className="display-lg">Transfert ou mise à disposition</h2>
            <p className="lead mt-5 text-neige/80">
              Pour une seule adresse, un transfert suffit. Si vous avez plusieurs rendez-vous, le chauffeur peut rester avec vous.
            </p>
          </div>

          <div className="mt-14 border-t border-neige/15 lg:mt-20">
            <article className="grid gap-x-16 gap-y-8 border-b border-neige/15 py-10 lg:grid-cols-[4fr_8fr] lg:py-14">
              <div>
                <h3 className="display-md">Transfert</h3>
                <p className="mt-3 max-w-[40ch] text-neige/80">
                  D’un point à un autre, à l’heure convenue. Ajoutez le retour si vous le connaissez déjà.
                </p>
                <TextLink href="/reservation?type=aller-simple" className="mt-3">Réserver un transfert</TextLink>
              </div>
              <TripLine
                label="Déroulement d’un transfert"
                stops={[
                  { label: "Prise en charge", detail: "Aéroport, gare, hôtel ou bureau" },
                  { label: "Destination", detail: "Le chauffeur repart" },
                ]}
              />
            </article>
            <article className="grid gap-x-16 gap-y-8 border-b border-neige/15 py-10 lg:grid-cols-[4fr_8fr] lg:py-14">
              <div>
                <h3 className="display-md">Mise à disposition</h3>
                <p className="mt-3 max-w-[40ch] text-neige/80">
                  Le véhicule et le chauffeur restent avec vous pendant la durée choisie, de 2 à 14&nbsp;heures en ligne. Le programme peut
                  changer en route.
                </p>
                <TextLink href="/reservation?type=mise-a-disposition" className="mt-3">Réserver une mise à disposition</TextLink>
              </div>
              <TripLine
                label="Exemple de journée en mise à disposition"
                stops={[
                  { label: "Prise en charge", detail: "À votre porte" },
                  { label: "Réunion", detail: "Le chauffeur attend" },
                  { label: "Déjeuner", detail: "Le chauffeur attend" },
                  { label: "Visite", detail: "Le chauffeur attend" },
                  { label: "Retour", detail: "Quand vous avez terminé" },
                ]}
              />
            </article>
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-16 gap-y-14 lg:grid-cols-[6fr_6fr]">
          <div className="lg:py-6">
            <h2 className="display-lg max-w-[16ch]" data-reveal>L’accueil de vos invités</h2>
            <p className="lead mt-6 max-w-[48ch]">
              Vous recevez un client ou un partenaire&nbsp;? Donnez-nous son nom, son heure d’arrivée et un numéro où le joindre.
              Nous allons le chercher et nous le conduisons jusqu’à vous.
            </p>
            <dl className="mt-10 border-t border-encre/15" data-reveal>
              {guests.map((g) => (
                <div key={g.who} className="border-b border-encre/15 py-5">
                  <dt className="text-[1.1875rem] font-medium leading-snug">{g.who}</dt>
                  <dd className="mt-1 max-w-[50ch] text-granit">{g.what}</dd>
                </div>
              ))}
            </dl>
            <p className="mt-8 max-w-[52ch]">
              Pour une conférence ou plusieurs navettes le même jour, nous préparons le plan des trajets avec vous.
            </p>
            <p className="mt-2 flex flex-wrap gap-x-8 gap-y-1">
              <TextLink href="/transport-sur-mesure">Organiser un événement</TextLink>
              <TextLink href="/flotte">Voir la flotte</TextLink>
            </p>
          </div>
          <Photo
            name="s-porte-ouverte"
            sizes="(max-width: 1023px) 100vw, 45vw"
            className="aspect-[5/6] rounded-card sm:aspect-[4/3] lg:aspect-auto lg:min-h-[44rem]"
            focus="62% 60%"
          />
        </div>
      </section>

      <CtaBand
        title={"Réservez votre déplacement"}
        text="Indiquez la date, l’adresse et l’heure de départ. Nous vous répondons avec le prix et la confirmation."
        href="/reservation?vehicule=classe-s"
        action="Réserver un trajet"
      />
    </>
  );
}
