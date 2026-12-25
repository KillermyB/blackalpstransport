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
    "Mariages, anniversaires, séminaires, concerts et navettes en Valais. Berline, van et minibus avec chauffeur, combinés selon votre programme.",
  alternates: { canonical: "/transport-sur-mesure" },
};

const occasions = [
  { title: "Anniversaires et fêtes privées", text: "Un aller en fin de journée, un retour à l’heure que vous fixez. Personne n’a besoin de reprendre le volant." },
  { title: "Enterrements de vie de garçon ou de jeune fille", text: "Un programme à plusieurs étapes et un groupe qui reste ensemble, jusqu’à 16 dans le même véhicule." },
  { title: "Séminaires et conférences", text: "De la gare ou de l’aéroport à la salle, puis au restaurant et à l’hôtel." },
  { title: "Concerts et spectacles", text: "Nous vous déposons près de l’entrée et convenons d’un point de rendez-vous pour la sortie." },
  { title: "Navettes", text: "Le même véhicule fait plusieurs rotations entre deux lieux, selon l’horaire donné à vos invités." },
];

export default function SurMesurePage() {
  return (
    <>
      <PageHero
        title="Le jour J, personne ne cherche la route"
        lead="Mariage, fête, séminaire ou concert. Nous composons les trajets et les véhicules avec vous, de la première idée au dernier retour."
        photo="sprinter-soir"
        focus="50% 62%"
      >
        <ButtonLink href="/reservation?type=mise-a-disposition" variant="snow">Réserver une date</ButtonLink>
        <ButtonLink href="/contact" variant="ghost">Décrire votre projet</ButtonLink>
      </PageHero>

      <section className="bg-neige">
        <div className="wrap section-y grid items-stretch gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
          <Photo name="v-printemps" sizes="(max-width: 1023px) 100vw, 54vw" className="aspect-[4/5] rounded-card sm:aspect-square lg:aspect-[4/5]" focus="45% 70%" />
          <div className="flex flex-col">
            <div data-reveal>
              <h2 className="display-lg max-w-[13ch]">Un mariage, plusieurs trajets</h2>
              <p className="lead mt-6 max-w-[42ch]">
                Les mariés en Classe S, les témoins en Classe V, les invités en Sprinter. Chacun part au bon moment et arrive au bon
                endroit.
              </p>
              <p className="mt-5 max-w-[46ch] text-granit">
                Dites-nous où se tiennent la cérémonie, les photos et le repas. Nous plaçons les trajets entre les trois, et nous
                prévoyons les retours de la soirée.
              </p>
              <TextLink href="/reservation?type=mise-a-disposition&vehicule=classe-s" className="mt-4">Réserver la Classe S pour un mariage</TextLink>
            </div>
            <Photo name="s-hotel" sizes="280px" className="mt-12 aspect-square w-[min(17.5rem,70%)] rounded-card lg:mt-auto" focus="55% 60%" />
          </div>
        </div>
      </section>

      <section className="bg-laque text-neige">
        <div className="wrap section-y grid gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
          <div>
            <h2 className="display-lg max-w-[18ch]" data-reveal>Et toutes les autres occasions de partir ensemble</h2>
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
            <p className="small mt-4 text-brume">Le Sprinter, jusqu’à 16 passagers, sièges en cuir matelassé.</p>
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y">
          <div className="grid gap-x-16 gap-y-12 lg:grid-cols-[4fr_8fr]">
            <div data-reveal>
              <h2 className="display-lg max-w-[12ch]">Une feuille de route pour la journée</h2>
              <p className="mt-6 max-w-[42ch]">
                Vous nous donnez les lieux, les horaires et le nombre de personnes. Nous choisissons les véhicules et vous soumettons un
                plan, que nous ajustons avec vous. Le jour venu, les chauffeurs le suivent et vous profitez de la fête.
              </p>
            </div>
            <div data-reveal>
              <DayPlan
                caption="Exemple pour un mariage, avec trois véhicules. Le vôtre suivra votre programme."
                steps={[
                  { time: "13 h 30", vehicle: "Sprinter", trip: "Les invités, de l’hôtel à l’église" },
                  { time: "14 h 15", vehicle: "Classe S", trip: "Les mariés, de la maison à l’église" },
                  { time: "15 h 45", vehicle: "Classe V", trip: "La famille et les témoins, vers le lieu des photos" },
                  { time: "17 h 30", vehicle: "Sprinter", trip: "Les invités, de l’apéritif à la salle" },
                  { time: "23 h 00", vehicle: "Sprinter", trip: "Premier retour à l’hôtel, puis d’autres selon la soirée" },
                ]}
              />
            </div>
          </div>

          <div className="mt-20 grid items-center gap-x-16 gap-y-10 lg:mt-32 lg:grid-cols-2">
            <div data-reveal>
              <h2 className="display-lg max-w-[17ch]">Pour une famille, un comité ou une entreprise</h2>
              <p className="lead mt-6 max-w-[46ch]">
                Nous travaillons avec des particuliers, des associations, des entreprises et des organisateurs d’événements.
              </p>
              <p className="mt-5 max-w-[50ch] text-granit">
                Un séminaire ne se prépare pas comme un anniversaire. Racontez-nous le vôtre, même si tout n’est pas encore
                décidé&nbsp;: une date et un nombre de personnes suffisent pour commencer.
              </p>
              <p className="mt-4 flex flex-col items-start">
                <TextLink href="/business-et-vip">Déplacements d’entreprise</TextLink>
                <TextLink href="/transport-handicap-et-seniors">Un invité en fauteuil roulant</TextLink>
                <TextLink href="/flotte">Les véhicules en détail</TextLink>
              </p>
            </div>
            <Photo name="sprinter-coteaux" sizes="(max-width: 1023px) 100vw, 46vw" className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:aspect-[4/5]" focus="60% 55%" />
          </div>
        </div>
      </section>

      <CtaBand
        title="Racontez-nous votre événement"
        text="Une date, un lieu, un nombre de personnes. Nous vous proposons une combinaison de véhicules et un prix."
        href="/reservation?type=mise-a-disposition"
        action="Réserver une date"
      />
    </>
  );
}
