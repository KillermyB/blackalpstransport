import Link from "next/link";
import type { ReactNode } from "react";
import { Photo } from "@/components/ui/photo";

const parts: { term: string; text: ReactNode }[] = [
  { term: "Trajet", text: "D’où part la voiture et où elle va\u00A0: un transfert aéroport ou un trajet en Suisse." },
  { term: "Date", text: "Un jour précis. Il fait partie de l’offre et ne se choisit pas." },
  { term: "Heure", text: "L’heure de départ, fixée elle aussi." },
  {
    term: "Véhicule",
    text: (
      <>
        Il est entièrement privé et prend de 1 à 16&nbsp;passagers, selon <Link href="/flotte" className="text-neige underline decoration-neige/40 underline-offset-4 transition-colors duration-200 hover:decoration-neige">le&nbsp;modèle</Link>.
      </>
    ),
  },
];

/** Ensuite, lire l'offre. À droite, la Classe V sort déjà de l'image. */
export function Offer() {
  return (
    <section aria-labelledby="lm-offre" className="lm-offer bg-laque text-neige">
      <figure className="lm-leaving">
        <Photo name="v-automne-profil" focus="var(--focus)" quality={82} sizes="(max-width: 1023px) 100vw, 50vw" className="h-full w-full" />
        <span aria-hidden className="lm-leaving-scrim" />
      </figure>
      <div className="wrap lm-offer-body">
        <h2 id="lm-offre" className="display-lg max-w-[15ch]">Vérifiez ce que l’offre indique</h2>
        <dl data-reveal className="lm-parts">
          {parts.map((p) => (
            <div key={p.term} className="lm-part">
              <dt className="lm-part-term">{p.term}</dt>
              <dd className="lm-part-text">{p.text}</dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}
