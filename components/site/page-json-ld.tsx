"use client";

import { usePathname } from "next/navigation";
import { mainNav, services, site } from "@/lib/site";

const pages = [
  ...services,
  ...mainNav,
  { href: "/reservation", label: "Réservation" },
  { href: "/mentions-legales", label: "Mentions légales" },
  { href: "/privacy", label: "Protection des données" },
];
const types: Record<string, string> = { "/contact": "ContactPage", "/notre-histoire": "AboutPage" };

/** La page ouverte et son fil d'Ariane. Null pour la 404 et la page privée des demandes. */
export function pageData(path: string) {
  const page = pages.find((p) => p.href === path);
  if (!page) return null;
  const url = site.url + page.href;
  return {
    "@context": "https://schema.org",
    "@type": types[page.href] ?? "WebPage",
    "@id": `${url}#page`,
    url,
    name: page.label,
    inLanguage: "fr-CH",
    isPartOf: { "@id": `${site.url}/#site` },
    about: { "@id": services.some((s) => s.href === page.href) ? `${url}#service` : `${site.url}/#entreprise` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Accueil", item: `${site.url}/` },
        { "@type": "ListItem", position: 2, name: page.label, item: url },
      ],
    },
  };
}

/** Écrit dans le HTML à la construction : la mise en page commune, elle, ne connaît pas l'adresse. */
export function PageJsonLd() {
  const data = pageData(usePathname());
  return data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
