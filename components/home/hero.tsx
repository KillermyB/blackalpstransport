import { getImageProps } from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { photo } from "@/lib/media";
import { HeroLights, HeroNight } from "./hero-lights";
import localFont from "next/font/local";
import "./hero.css";

const etroit = localFont({ src: "../../app/fonts/archivo-etroit.woff2", weight: "500", declarations: [{ prop: "font-stretch", value: "62%" }], variable: "--font-etroit", display: "swap", adjustFontFallback: false });

const lines = [
  { href: "/last-minute", title: "Last Minute", text: "Jusqu’à 50\u00A0% sur une sélection de trajets" },
  { href: "/flotte", title: "La flotte", text: "De la berline au minibus de 16\u00A0places" },
  { href: "/notre-histoire", title: "Notre histoire", text: "Du père à la\u00A0fille, en\u00A02026" },
];

/**
 * La une d'un magazine : une photo plein écran, un mot de marge à marge.
 * Le mot passe derrière le toit de la voiture (découpe calée sur la photo, voir hero.css).
 * Écran large : la Classe S devant le lac. Écran en hauteur : la même, face à la montagne.
 * Quand il fait nuit à Granges, la photo passe de nuit (hero-lights.tsx).
 */
export function Hero() {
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
    <section className={`une bg-laque text-neige ${etroit.variable}`} suppressHydrationWarning>
      <HeroNight />
      <picture>
        <source media="(max-aspect-ratio: 1/1)" srcSet={tallSet} sizes="max(100vw, 61.3vh)" />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt vient de getImageProps */}
        <img {...wideImg} className="une-plate une-photo" />
      </picture>
      <div className="une-shade" aria-hidden="true" />
      <HeroLights />

      <h1>
        <span className="une-plate une-behind"><span className="une-word">Chauffeur</span></span>{" "}
        <span className="une-rest">privé en&nbsp;Valais</span>
      </h1>

      <div className="une-action">
        <ButtonLink href="/reservation" variant="snow">Réserver un trajet</ButtonLink>
      </div>

      <ul className="une-lines">
        {lines.map((l) => (
          <li key={l.href}>
            <Link href={l.href} className="une-line">
              <span className="une-line-title">{l.title}</span>
              <span className="une-line-text">{l.text}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
