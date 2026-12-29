import { pick, type Lang } from "./i18n";

export const site = {
  name: "Black Alps Transport",
  legalName: "Black Alps Transport Sàrl",
  url: "https://www.blackalpstransport.com",
  phone: "079 268 02 03",
  phoneIntl: "+41792680203",
  email: "info@blackalpstransport.com",
  address: { street: "Route du Canal Neuf 33", zip: "3977", city: "Granges", region: "Valais", country: "Suisse" },
  maps: "https://www.google.com/maps/search/?api=1&query=Route+du+Canal+Neuf+33%2C+3977+Granges%2C+Suisse",
  instagram: "https://www.instagram.com/blackalps.official/",
  instagramHandle: "@blackalps.official",
  facebook: "https://www.facebook.com/people/Black-Alps-Transport/61580020017237/",
  /** Ouvre « laisser un avis » sur la fiche Google de l'entreprise. */
  googleReview: "https://search.google.com/local/writereview?placeid=ChIJJUtyMkhZYYkRuP2zoEDkqBA",
} as const;

/** Le numéro tel qu'il s'écrit dans la page : avec l'indicatif pour qui appelle de l'étranger. */
export const phoneIn = (lang: Lang) => pick(lang)<string>(site.phone, "+41\u00A079\u00A0268\u00A002\u00A003");
export const countryIn = (lang: Lang) => pick(lang)<string>(site.address.country, "Switzerland");

export const telHref = `tel:${site.phoneIntl}`;
export const mailHref = `mailto:${site.email}`;

export function whatsappHref(message?: string) {
  const base = `https://wa.me/${site.phoneIntl.replace("+", "")}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export const services = [
  {
    href: "/voyage-et-loisirs",
    label: "Voyage et loisirs",
    short: "Aéroports, excursions, sorties en famille ou entre amis",
    en: { label: "Airport transfers", short: "Airports, day trips, outings with family or friends" },
  },
  {
    href: "/business-et-vip",
    label: "Business et VIP",
    short: "Rendez-vous, séminaires, accueil de vos clients",
    en: { label: "Business and VIP", short: "Meetings, conferences, welcoming your guests" },
  },
  {
    href: "/transport-handicap-et-seniors",
    label: "Handicap et seniors",
    short: "Véhicule avec plateforme pour fauteuil roulant",
    en: { label: "Accessible transport", short: "A vehicle with a wheelchair lift" },
  },
  {
    href: "/transport-sur-mesure",
    label: "Transport sur mesure",
    short: "Mariages, fêtes, navettes et événements",
    en: { label: "Weddings and events", short: "Weddings, parties, conferences and shuttles" },
  },
] as const;

export const mainNav = [
  { href: "/flotte", label: "Flotte", en: { label: "Fleet" } },
  { href: "/last-minute", label: "Last Minute", en: { label: "Last Minute" } },
  { href: "/notre-histoire", label: "Notre histoire", en: { label: "Our story" } },
  { href: "/avis", label: "Avis", en: { label: "Reviews" } },
  { href: "/contact", label: "Contact", en: { label: "Contact" } },
] as const;

/** Les mêmes listes, avec leurs textes dans la langue de la page. `href` reste l'adresse française (lib/i18n.ts). */
export const servicesIn = (lang: Lang) => services.map(({ en, ...s }) => ({ ...s, ...pick(lang)<{ label: string; short: string }>(s, en) }));
export const mainNavIn = (lang: Lang) => mainNav.map(({ en, ...n }) => ({ ...n, ...pick(lang)<{ label: string }>(n, en) }));
