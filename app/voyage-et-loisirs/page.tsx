import type { Metadata } from "next";
import { DetailList } from "@/components/service/detail-list";
import { GroupSize } from "@/components/service/group-size";
import { TextLink } from "@/components/service/text-link";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { destinations } from "@/lib/routes";

export const metadata: Metadata = {
  title: "Transfert aéroport Sion et Genève",
  description:
    "Transferts depuis et vers les aéroports de Sion et de Genève, excursions et sorties en groupe avec chauffeur en Valais, jusqu’à 16 passagers.",
  alternates: { canonical: "/voyage-et-loisirs" },
};

const SION = "Aéroport de Sion";
const GENEVE = "Genève Aéroport";
const from = (place: string) => `/reservation?depart=${encodeURIComponent(place)}`;
const to = (place: string) => `/reservation?arrivee=${encodeURIComponent(place)}`;

/** « Comptez environ 1 h 55 de route », tiré des trajets de référence. */
function genevaTime() {
  const minutes = destinations.find((d) => d.id === "geneve-aeroport")?.minutes;
  if (!minutes) return "";
  const m = minutes % 60;
  return ` Depuis Granges, comptez environ ${Math.floor(minutes / 60)}\u00A0h${m ? `\u00A0${String(m).padStart(2, "0")}` : ""} de route, hors trafic.`;
}

const airports = [
  {
    name: SION,
    text: "Nous vous y déposons pour le départ, ou nous vous prenons en charge dès votre arrivée pour vous conduire à l’hôtel, au chalet ou chez vous.",
  },
  {
    name: "Aéroport de Genève",
    place: GENEVE,
    text: `Nous assurons la liaison entre Sion et Genève dans les deux sens, avec un départ de chez vous si vous habitez ailleurs en Valais.${genevaTime()}`,
  },
];

export default function VoyagePage() {
  return (
    <>
      <PageHero
        title="Un vol à prendre, une journée à partager"
        lead="Transferts vers les aéroports de Sion et de Genève, excursions et sorties à plusieurs. Nous roulons en Valais, dans toute la Suisse et à l’étranger."
        photo="v-aeroport-sion"
        focus="50% 60%"
      >
        <ButtonLink href="/reservation?type=aller-simple" variant="snow">Réserver un transfert</ButtonLink>
        <ButtonLink href="#sorties" variant="ghost">Organiser une sortie</ButtonLink>
      </PageHero>

      <section className="bg-neige">
        <div className="wrap section-y">
          <h2 className="display-lg max-w-[18ch]" data-reveal>De la piste à votre porte, et retour</h2>
          <ul className="mt-10 border-t border-encre/15 lg:mt-14" data-reveal>
            {airports.map((a) => (
              <li key={a.name} className="grid gap-x-12 gap-y-4 border-b border-encre/15 py-8 lg:grid-cols-[5fr_7fr] lg:py-10">
                <h3 className="display-md">{a.name}</h3>
                <div>
                  <p className="lead max-w-[56ch]">{a.text}</p>
                  <p className="mt-3 flex flex-wrap gap-x-8 gap-y-1">
                    <TextLink href={to(a.place ?? a.name)}>J’ai un vol à prendre</TextLink>
                    <TextLink href={from(a.place ?? a.name)}>J’arrive par cet aéroport</TextLink>
                  </p>
                </div>
              </li>
            ))}
          </ul>

          <div className="mt-16 grid items-center gap-x-16 gap-y-10 lg:mt-28 lg:grid-cols-2">
            <Photo
              name="sprinter-aeroport-sion"
              sizes="(max-width: 1023px) 100vw, 45vw"
              className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:aspect-[4/5]"
              focus="55% 62%"
            />
            <div data-reveal>
              <h2 className="display-lg max-w-[16ch]">Pour vous attendre au bon endroit</h2>
              <p className="lead mt-5 max-w-[46ch]">
                Quelques précisions suffisent pour préparer votre arrivée. Donnez-les en réservant, ou plus tard par téléphone.
              </p>
              <DetailList
                className="mt-8"
                items={[
                  { term: "Le numéro de vol", text: "Il nous indique d’où vous venez et quand vous devez atterrir." },
                  { term: "Les bagages", text: "Combien de valises, et ce qui prend de la place\u00A0: skis, poussette, vélo, instrument." },
                  { term: "Les enfants", text: "Leur âge et leur taille, pour parler ensemble des sièges à prévoir." },
                  { term: "L’adresse d’arrivée", text: "Le nom de l’hôtel ou du chalet, et l’accès s’il est difficile à trouver ou enneigé." },
                ]}
              />
            </div>
          </div>
        </div>
      </section>

      <section id="sorties" className="bg-laque text-neige">
        <div className="wrap section-y">
          <div className="grid gap-4 md:grid-cols-[2fr_1fr] lg:gap-6">
            <Photo name="sprinter-prairie" sizes="(max-width: 767px) 100vw, 60vw" className="aspect-[4/3] rounded-card" />
            <Photo name="v-ciel-etoile" sizes="(max-width: 767px) 100vw, 30vw" className="aspect-[4/3] rounded-card md:aspect-auto" focus="50% 35%" />
          </div>
          <div className="mt-12 grid gap-x-16 gap-y-6 lg:mt-16 lg:grid-cols-[5fr_7fr]" data-reveal>
            <h2 className="display-lg max-w-[14ch]">Tout le monde profite, même au retour</h2>
            <div>
              <p className="display-md text-brume">
                Une <span className="text-neige">sortie en famille</span>, un <span className="text-neige"><span className="whitespace-nowrap">week-end</span> entre amis</span>,
                une <span className="text-neige">excursion</span> d’un bout à l’autre de la vallée, une{" "}
                <span className="text-neige">fête privée</span> qui finit tard.
              </p>
              <p className="mt-6 max-w-[58ch] text-neige/80">
                Vous choisissez la destination, les arrêts et l’heure du départ. Nous nous occupons de la route. Si le programme
                comporte plusieurs étapes, réservez une mise à disposition&nbsp;: le véhicule et le chauffeur restent avec vous.
              </p>
              <TextLink href="/reservation?type=mise-a-disposition" className="mt-4">Réserver un chauffeur à l’heure</TextLink>
            </div>
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y">
          <div className="grid items-start gap-x-16 gap-y-12 lg:grid-cols-[7fr_5fr]">
            <div data-reveal>
              <h2 className="display-lg">Combien serez-vous&nbsp;?</h2>
              <div className="mt-10">
                <GroupSize
                  rows={[
                    { size: "1 à 3", vehicle: "Mercedes Classe S", id: "classe-s", text: "La berline, pour voyager au calme entre la maison et l’aéroport." },
                    { size: "4 à 7", vehicle: "Mercedes Classe V", id: "classe-v", text: "Le van, avec des sièges individuels et de la place pour les bagages ou les skis." },
                    { size: "8 à 16", vehicle: "Mercedes Sprinter", id: "sprinter", text: "Le minibus, pour garder tout le groupe dans le même véhicule." },
                  ]}
                />
              </div>
            </div>
            <div className="lg:sticky lg:top-28">
              <Photo name="sprinter-hiver" sizes="(max-width: 1023px) 100vw, 38vw" className="aspect-[4/3] rounded-card lg:aspect-square" focus="38% 70%" />
              <p className="mt-6 max-w-[46ch]">
                Quelqu’un voyage en fauteuil roulant&nbsp;? Un véhicule avec plateforme lui permet de monter sans le quitter.
              </p>
              <TextLink href="/transport-handicap-et-seniors">Voir le véhicule adapté</TextLink>
            </div>
          </div>
        </div>
      </section>

      <CtaBand
        title="Votre vol a déjà une date"
        text="Indiquez-la dans l’agenda avec le lieu de départ et le numéro de vol. Nous vous répondons avec le prix et la confirmation."
        action="Réserver un transfert"
      />
    </>
  );
}
