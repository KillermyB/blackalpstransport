import type { ReactNode } from "react";
import { TextLink } from "@/components/service/text-link";
import { Photo } from "@/components/ui/photo";

const details: { term: string; text: string }[] = [
  { term: "Le numéro de vol", text: "Il nous indique votre provenance et l’heure d’arrivée prévue." },
  { term: "Les bagages", text: "Le nombre de valises et les objets encombrants\u00A0: skis, poussette, vélo, instrument." },
  { term: "Les enfants", text: "Leur âge et leur taille, pour convenir avec vous des sièges à prévoir." },
  { term: "L’adresse", text: "Le nom de l’hôtel ou du chalet, et l’accès s’il est difficile à trouver ou enneigé." },
];

const Key = ({ children }: { children: ReactNode }) => <strong className="font-[inherit] text-encre">{children}</strong>;

/** Une demande type, écrite comme un client l'écrirait, puis ce que chaque détail nous apporte. */
export function Prepare() {
  return (
    <section aria-labelledby="preparer" className="bg-neige">
      <div className="wrap section-y">
        <div className="grid gap-x-12 gap-y-10 lg:grid-cols-12">
          <div data-reveal className="lg:col-span-8">
            <h2 id="preparer" className="display-md">Préparer votre transfert, en quatre phrases</h2>
            <blockquote className="display-lg mt-6 text-granit lg:mt-10 lg:leading-[1.24]">
              <p>
                «&nbsp;Nous arrivons à Genève par le <Key>vol LX&nbsp;1234</Key>. Nous avons <Key>quatre valises et deux paires de skis</Key>. Notre{" "}
                <Key>fille a quatre ans</Key> et mesure un mètre. Nous logeons <Key>au chalet, au bout d’un chemin</Key> souvent enneigé.&nbsp;»
              </p>
            </blockquote>
            <p className="mt-6 max-w-[50ch]">
              Un exemple, pas un modèle. Donnez ces détails dans votre demande, ou plus tard par téléphone.
            </p>
          </div>
          <Photo
            name="v-aeroport-sion"
            focus="50% 50%"
            quality={82}
            sizes="(max-width: 1023px) 100vw, 30vw"
            className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:col-span-4 lg:aspect-[3/4]"
          />
        </div>
        <dl className="mt-12 grid gap-x-8 border-t border-encre/15 sm:grid-cols-2 lg:mt-16 lg:grid-cols-4">
          {details.map((d) => (
            <div key={d.term} className="border-b border-encre/15 py-5 lg:border-b-0">
              <dt className="font-medium">{d.term}</dt>
              <dd className="mt-1.5 text-granit">{d.text}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-10 max-w-[60ch] lg:mt-14">
          L’un de vous se déplace en fauteuil roulant&nbsp;? Notre Sprinter adapté a une plateforme pour monter à bord sans quitter le fauteuil.
        </p>
        <TextLink href="/transport-handicap-et-seniors">Voir le Sprinter adapté</TextLink>
      </div>
    </section>
  );
}
