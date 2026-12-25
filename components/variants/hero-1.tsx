import { getImageProps } from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { photo } from "@/lib/media";
import "./hero-1.css";

const lines = [
  { href: "/last-minute", title: "Last minute", text: "Jusqu’à 50\u00A0% sur une sélection de trajets" },
  { href: "/flotte", title: "La flotte", text: "De la berline au minibus de 16\u00A0places" },
  { href: "/notre-histoire", title: "Notre histoire", text: "Du père à la\u00A0fille, en\u00A02026" },
];

/**
 * La une d'un magazine : une photo plein écran, un mot de marge à marge.
 * Le mot passe derrière le toit de la voiture (découpe calée sur la photo, voir hero-1.css).
 * Écran large : la Classe S devant le lac. Écran en hauteur : la même, face à la montagne.
 */
export function Hero1() {
  const wide = photo("s-lac");
  const tall = photo("s-route");
  const { props: wideImg } = getImageProps({
    src: wide.src, width: wide.width, height: wide.height, quality: 82, sizes: "100vw",
    alt: "Mercedes Classe S noire sur la route, les montagnes derrière elle", loading: "eager", fetchPriority: "high",
  });
  const { props: { srcSet: tallSet } } = getImageProps({
    src: tall.src, width: tall.width, height: tall.height, quality: 82, sizes: "100vw", alt: "",
  });

  return (
    <section className="h1-cover bg-laque text-neige">
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={tallSet} sizes="max(100vw, 64vh)" />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt vient de getImageProps */}
        <img {...wideImg} className="h1-plate" />
      </picture>
      <div className="h1-shade" aria-hidden="true" />

      <h1>
        <span className="h1-plate h1-behind"><span className="h1-word">Chauffeur</span></span>{" "}
        <span className="h1-rest">privé en&nbsp;Valais</span>
      </h1>

      <div className="h1-action">
        <ButtonLink href="/reservation" variant="snow">Réserver un trajet</ButtonLink>
      </div>

      <ul className="h1-lines">
        {lines.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="h1-line">
              <span className="h1-line-title">{l.title}</span>
              <span className="h1-line-text">{l.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
