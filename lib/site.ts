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
} as const;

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
  },
  {
    href: "/business-et-vip",
    label: "Business et VIP",
    short: "Rendez-vous, séminaires, accueil de vos clients",
  },
  {
    href: "/transport-handicap-et-seniors",
    label: "Handicap et seniors",
    short: "Véhicule avec plateforme pour fauteuil roulant",
  },
  {
    href: "/transport-sur-mesure",
    label: "Transport sur mesure",
    short: "Mariages, fêtes, navettes et événements",
  },
] as const;

export const mainNav = [
  { href: "/flotte", label: "Flotte" },
  { href: "/last-minute", label: "Last minute" },
  { href: "/notre-histoire", label: "Notre histoire" },
  { href: "/contact", label: "Contact" },
] as const;
