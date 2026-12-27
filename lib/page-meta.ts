import type { Metadata } from "next";
import { localeOf, localize, pick, type Lang } from "./i18n";
import { site } from "./site";

export const homeDescription = (lang: Lang) =>
  pick(lang)(
    "Chauffeur privé à Granges, entre Sion et Sierre\u00A0: aéroports, déplacements d’affaires, groupes jusqu’à 16\u00A0personnes et transport en fauteuil roulant.",
    "Private chauffeur in Granges, between Sion and Sierre: airport transfers, business travel, groups of up to 16\u00A0people and wheelchair-accessible transport.",
  );

const address = (lang: Lang, route: string) => site.url + localize(lang, route);

/**
 * Adresse officielle d'une page et sa version dans l'autre langue, pour les moteurs de recherche.
 * `x-default` : un visiteur ni francophone ni anglophone arrive sur la page anglaise.
 */
export const alternates = (lang: Lang, route: string): Metadata["alternates"] => ({
  canonical: address(lang, route),
  languages: { [localeOf.fr]: address("fr", route), [localeOf.en]: address("en", route), "x-default": address("en", route) },
});
