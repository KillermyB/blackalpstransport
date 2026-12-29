import { getImageProps } from "next/image";
import Link from "@/components/ui/link";
import { ButtonLink } from "@/components/ui/button";
import { pick, type Lang } from "@/lib/i18n";
import { photo } from "@/lib/media";
import { HeroLights, HeroNight } from "./hero-lights";
import localFont from "next/font/local";
import "./hero.css";

const etroit = localFont({ src: "../../app/fonts/archivo-etroit.woff2", weight: "500", declarations: [{ prop: "font-stretch", value: "62%" }], variable: "--font-etroit", display: "swap", adjustFontFallback: false });

const linesIn = (lang: Lang) => {
  const t = pick(lang);
  return [
  { href: "/last-minute", title: "Last Minute", text: t("Jusqu’à 50\u00A0% sur une sélection de trajets", "Up to 50% off selected rides") },
  { href: "/flotte", title: t("La flotte", "The fleet"), text: t("Jusqu’à 16\u00A0passagers", "Up to 16\u00A0passengers") },
  { href: "/notre-histoire", title: t("Notre histoire", "Our story"), text: t("De père à\u00A0fille", "From father to\u00A0daughter") },
  ];
};

/**
 * La une d'un magazine : une photo plein écran, un mot de marge à marge.
 * Le mot passe derrière le toit de la voiture (découpe calée sur la photo, voir hero.css).
 * Écran large : la Classe S devant le lac. Écran en hauteur : la Classe V dans la neige.
 * Quand il fait nuit à Granges, la photo large passe de nuit (hero-lights.tsx) ; en hauteur, toujours le jour.
 */
export function Hero({ lang }: { lang: Lang }) {
  const t = pick(lang);
  const wide = photo("s-lac");
  const tall = photo("v-hiver");
  const { props: wideImg } = getImageProps({
    src: wide.src, width: wide.width, height: wide.height, quality: 82, sizes: "100vw",
    alt: t("Mercedes noire de Black Alps Transport sur une route du Valais", "Black Alps Transport’s black Mercedes on a road in Valais"), loading: "eager", fetchPriority: "high",
  });
  const { props: { srcSet: tallSet } } = getImageProps({
    src: tall.src, width: tall.width, height: tall.height, quality: 82, sizes: "100vw", alt: "",
  });

  return (
    <section className={`une bg-laque text-neige ${etroit.variable}`} suppressHydrationWarning>
      <HeroNight />
      <picture>
        {/* Affichée sur 139vw au plus : 110vw donne aux téléphones 2,5 points par pixel, moitié moins lourd que l'original. */}
        <source media="(max-aspect-ratio: 1/1)" srcSet={tallSet} sizes="110vw" />
        {/* eslint-disable-next-line jsx-a11y/alt-text -- alt vient de getImageProps */}
        <img {...wideImg} className="une-plate une-photo" />
      </picture>
      <div className="une-shade" aria-hidden="true" />
      <HeroLights />

      <h1>
        <span className="une-plate une-behind"><span className="une-word">Chauffeur</span></span>{" "}
        <span className="une-rest">{t("privé en\u00A0Valais", "service in\u00A0Valais")}</span>
      </h1>

      <div className="une-action">
        <ButtonLink href="/reservation" variant="snow">{t("Réserver un trajet", "Book a ride")}</ButtonLink>
      </div>

      <ul className="une-lines">
        {linesIn(lang).map((l) => (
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
