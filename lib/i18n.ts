/**
 * Le site en français (adresses d'origine) et en anglais (sous /en).
 * Dans le code, un lien ou une page se nomme toujours par son adresse française ; `localize` donne l'adresse anglaise.
 * Les deux textes s'écrivent côte à côte : `t("Réserver", "Book")`. Changer l'un, c'est relire l'autre.
 */
export const langs = ["fr", "en"] as const;
export type Lang = (typeof langs)[number];

/** Pour `lang`, hreflang et les données structurées. */
export const localeOf: Record<Lang, string> = { fr: "fr-CH", en: "en" };

/** Pour les aperçus de partage. */
export const ogLocale: Record<Lang, string> = { fr: "fr_CH", en: "en_GB" };

const english: Record<string, string> = {
  "/": "/en",
  "/voyage-et-loisirs": "/en/airport-transfers",
  "/business-et-vip": "/en/business-and-vip",
  "/transport-handicap-et-seniors": "/en/accessible-transport",
  "/transport-sur-mesure": "/en/weddings-and-events",
  "/flotte": "/en/fleet",
  "/last-minute": "/en/last-minute",
  "/notre-histoire": "/en/our-story",
  "/avis": "/en/reviews",
  "/contact": "/en/contact",
  "/reservation": "/en/booking",
  "/privacy": "/en/privacy",
  "/mentions-legales": "/en/legal-notice",
};
const french = Object.fromEntries(Object.entries(english).map(([fr, en]) => [en, fr]));

/** Les pages publiées dans les deux langues, par leur adresse française. */
export const routes = Object.keys(english);

/** « /flotte?personnes=9#classe-v » devient « /en/fleet?personnes=9#classe-v ». Ce qui n'est pas une page du site ne change pas. */
export function localize(lang: Lang, href: string): string {
  if (lang === "fr" || !href.startsWith("/")) return href;
  const [, path, rest] = /^([^?#]*)(.*)$/.exec(href)!;
  return (english[path] ?? path) + rest;
}

/** L'adresse française de la page ouverte, dans une langue ou dans l'autre. */
export const routeOf = (pathname: string): string => french[pathname] ?? pathname;

/** Choisit entre les deux textes écrits côte à côte. */
export const pick = (lang: Lang) => <T,>(fr: T, en: T): T => (lang === "en" ? en : fr);
