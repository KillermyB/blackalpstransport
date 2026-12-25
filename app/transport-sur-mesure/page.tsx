import type { Metadata } from "next";
import { DayPlan } from "@/components/service/day-plan";
import { TextLink } from "@/components/service/text-link";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";

export const metadata: Metadata = {
  title: "Transport mariage et groupe en Valais",
  description:
    "Mariages, anniversaires, séminaires, concerts et navettes en Valais. Berline, van et minibus avec chauffeur, selon votre programme.",
  alternates: { canonical: "/transport-sur-mesure" },
};

const occasions = [
  { title: "Anniversaires et fêtes privées", text: "Un aller en fin de journée et un retour à l’heure convenue. Personne n’a besoin de conduire." },
  { title: "Enterrements de vie de garçon ou de jeune fille", text: "Plusieurs étapes dans la journée ou la soirée, et jusqu’à 16\u00A0personnes dans le même véhicule." },
  { title: "Séminaires et conférences", text: "De la gare ou de l’aéroport à la salle, puis au restaurant et à l’hôtel." },
  { title: "Concerts et spectacles", text: "Nous vous déposons près de l’entrée et convenons d’un point de rendez-vous pour la sortie." },
  { title: "Navettes", text: "Le même véhicule fait plusieurs allers-retours entre deux lieux, selon l’horaire communiqué à vos invités." },
];

export default function SurMesurePage() {
  return (
    <>
      <PageHero
        title="Transport pour mariages, fêtes et événements"
        lead="Un ou plusieurs véhicules avec chauffeur, en Valais et ailleurs. Nous préparons les trajets avec vous, de l’aller aux retours de la soirée."
        photo="sprinter-soir"
        focus="50% 62%"
      >
        <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow">Réserver une date</ButtonLink>
        <ButtonLink href="/contact" variant="ghost">Décrire votre projet</ButtonLink>
      </PageHero>

      <section className="bg-neige">
        <div className="wrap section-y grid items-stretch gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
          <Photo name="v-printemps" sizes="(max-width: 1023px) 100vw, 54vw" className="aspect-[4/5] w-full min-w-0 rounded-card sm:aspect-square lg:aspect-[4/5]" focus="45% 70%" />
          <div className="flex flex-col">
            <div data-reveal>
              <h2 className="display-lg max-w-[13ch]">Transport pour un mariage</h2>
              <p className="lead mt-6 max-w-[42ch]">
                Par exemple, les mariés en Classe S, les témoins en Classe V et les invités en Sprinter, chacun avec son heure de départ.
              </p>
              <p className="mt-5 max-w-[46ch] text-granit">
                Dites-nous où ont lieu la cérémonie, les photos et le repas. Nous organisons les trajets entre ces lieux et les retours de la
                soirée.
              </p>
              <TextLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" className="mt-4">Réserver la Classe S pour un mariage</TextLink>
            </div>
            <div className="mt-12 lg:mt-auto lg:pt-12">
              <Photo name="s-hotel" sizes="(max-width: 1023px) 92vw, 38vw" className="aspect-[4/3] rounded-card" focus="55% 60%" />
            </div>
          </div>
        </div>
      </section>

      <section className="bg-laque text-neige">
        <div className="wrap section-y grid gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
          <div>
            <h2 className="display-lg max-w-[18ch]" data-reveal>Fêtes, séminaires, concerts et navettes</h2>
            <ul className="mt-10 border-t border-neige/15 lg:mt-14">
              {occasions.map((o) => (
                <li key={o.title} className="border-b border-neige/15 py-7">
                  <h3 className="display-md max-w-[26ch]">{o.title}</h3>
                  <p className="mt-2 max-w-[56ch] text-brume">{o.text}</p>
                </li>
              ))}
            </ul>
          </div>
          <div className="lg:sticky lg:top-28 lg:self-start">
            <Photo name="sprinter-interieur" sizes="(max-width: 1023px) 100vw, 38vw" className="aspect-[3/4] rounded-card sm:aspect-[4/3] lg:aspect-[3/4]" />
            <p className="small mt-4 text-brume">Le Sprinter, jusqu’à 16&nbsp;passagers, avec des sièges en cuir matelassé.</p>
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y">
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[4fr_8fr]">
            <div data-reveal>
              <h2 className="display-lg max-w-[12ch]">Un horaire pour toute la journée</h2>
              <p className="mt-6 max-w-[42ch]">
                Vous nous donnez les lieux, les horaires et le nombre de personnes. Nous vous proposons les véhicules et un horaire, que nous
                ajustons avec vous jusqu’à ce qu’il convienne.
              </p>
            </div>
            <div data-reveal>
              <DayPlan
                caption="Exemple pour un mariage, avec trois véhicules. Votre horaire dépendra de votre programme."
                steps={[
                  { time: "13\u00A0h\u00A030", vehicle: "Sprinter", trip: "Les invités, de l’hôtel à l’église" },
                  { time: "14\u00A0h\u00A015", vehicle: "Classe S", trip: "Les mariés, de la maison à l’église" },
                  { time: "15\u00A0h\u00A045", vehicle: "Classe V", trip: "La famille et les témoins, vers le lieu des photos" },
                  { time: "17\u00A0h\u00A030", vehicle: "Sprinter", trip: "Les invités, de l’apéritif à la salle" },
                  { time: "23\u00A0h", vehicle: "Sprinter", trip: "Premier retour à l’hôtel, puis d’autres selon la soirée" },
                ]}
              />
            </div>
          </div>

          <div className="mt-20 grid items-center gap-x-16 gap-y-10 lg:mt-32 lg:grid-cols-2">
            <div data-reveal>
              <h2 className="display-lg max-w-[17ch]">Particuliers, associations et entreprises</h2>
              <p className="lead mt-6 max-w-[46ch]">
                Une famille, un comité ou une entreprise n’ont pas les mêmes besoins. Nous partons de votre programme.
              </p>
              <p className="mt-5 max-w-[50ch] text-granit">
                Décrivez-nous votre projet, même si tout n’est pas encore décidé&nbsp;: une date et un nombre de personnes suffisent pour
                commencer.
              </p>
              <p className="mt-4 flex flex-col items-start">
                <TextLink href="/business-et-vip">Chauffeur pour entreprises</TextLink>
                <TextLink href="/transport-handicap-et-seniors">Transport en fauteuil roulant</TextLink>
                <TextLink href="/flotte">Voir la flotte</TextLink>
              </p>
            </div>
            <Photo name="sprinter-coteaux" sizes="(max-width: 1023px) 100vw, 46vw" className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:aspect-[4/5]" focus="60% 55%" />
          </div>
        </div>
      </section>

      <CtaBand
        title="Parlez-nous de votre événement"
        text="Indiquez la date, le lieu et le nombre de personnes. Nous vous répondons avec une proposition de véhicules et un prix."
        href="/reservation?type=mise-a-disposition"
        action="Réserver une date"
      />
    </>
  );
}
