import { localeOf } from "@/lib/i18n";
import { services, site } from "@/lib/site";
import { PageJsonLd } from "./page-json-ld";

const business = `${site.url}/#entreprise`;

const valais = `${site.url}/#valais`;

const areaServed = [
  ...["Sion", "Sierre", "Crans-Montana"].map((name) => ({ "@type": "City", name })),
  { "@type": "AdministrativeArea", "@id": valais, name: "Valais" },
  { "@type": "Country", name: "Suisse" },
];

/** Données structurées de l'entreprise. Seulement des faits publiés sur le site : ni horaires, ni prix, ni avis. */
export const businessData = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "LocalBusiness",
      "@id": business,
      name: site.name,
      legalName: site.legalName,
      description: "Entreprise familiale de transport avec chauffeur, à Granges en Valais.",
      url: `${site.url}/`,
      logo: `${site.url}/icon-512.png`,
      image: `${site.url}/opengraph-image`,
      telephone: site.phoneIntl,
      email: site.email,
      address: {
        "@type": "PostalAddress",
        streetAddress: site.address.street,
        postalCode: site.address.zip,
        addressLocality: site.address.city,
        addressRegion: "VS",
        addressCountry: "CH",
      },
      hasMap: site.maps,
      areaServed,
      sameAs: [site.instagram, site.facebook],
    },
    {
      "@type": "TaxiService",
      "@id": `${site.url}/#transport`,
      name: "Transport avec chauffeur",
      provider: { "@id": business },
      areaServed,
      hasOfferCatalog: {
        "@type": "OfferCatalog",
        name: "Services",
        itemListElement: services.map((s) => ({
          "@type": "Offer",
          itemOffered: {
            "@type": "Service",
            "@id": `${site.url}${s.href}#service`,
            name: s.label,
            description: s.short,
            url: `${site.url}${s.href}`,
            provider: { "@id": business },
            areaServed: { "@id": valais },
          },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#site`,
      url: `${site.url}/`,
      name: site.name,
      inLanguage: Object.values(localeOf),
      publisher: { "@id": business },
    },
  ],
};

export function JsonLd() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(businessData).replace(/</g, "\\u003c") }} />
      <PageJsonLd />
    </>
  );
}
