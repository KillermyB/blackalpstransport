import { services, site } from "@/lib/site";

const business = `${site.url}/#entreprise`;

const areaServed = [
  { "@type": "AdministrativeArea", name: "Valais" },
  { "@type": "Country", name: "Suisse" },
];

/** Données structurées de l'entreprise. Seulement des faits publiés sur le site. */
const data = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "LocalBusiness",
      "@id": business,
      name: site.name,
      legalName: site.legalName,
      description: "Entreprise familiale de transport avec chauffeur, à Granges en Valais.",
      url: site.url,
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
          itemOffered: { "@type": "Service", name: s.label, description: s.short, url: `${site.url}${s.href}` },
        })),
      },
    },
    {
      "@type": "WebSite",
      "@id": `${site.url}/#site`,
      url: site.url,
      name: site.name,
      inLanguage: "fr-CH",
      publisher: { "@id": business },
    },
  ],
};

export function JsonLd() {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}
