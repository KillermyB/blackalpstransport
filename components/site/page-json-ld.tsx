"use client";

import { localeOf, localize, pick, type Lang } from "@/lib/i18n";
import { mainNavIn, services, servicesIn, site } from "@/lib/site";
import { useLang, useRoute } from "./lang";

const pagesIn = (lang: Lang) => {
  const t = pick(lang);
  return [
    ...servicesIn(lang),
    ...mainNavIn(lang),
    { href: "/reservation", label: t("Réservation", "Booking") },
    { href: "/mentions-legales", label: t("Mentions légales", "Legal notice") },
    { href: "/privacy", label: t("Protection des données", "Privacy") },
  ];
};
const types: Record<string, string> = { "/contact": "ContactPage", "/notre-histoire": "AboutPage" };

/** La page ouverte (`path`, son adresse française) et son fil d'Ariane. Null pour la 404 et la page privée des demandes. */
export function pageData(path: string, lang: Lang = "fr") {
  const page = pagesIn(lang).find((p) => p.href === path);
  if (!page) return null;
  const url = site.url + localize(lang, page.href);
  // L'entreprise et ses services sont décrits une fois, à leurs adresses françaises (json-ld.tsx).
  const service = `${site.url}${page.href}#service`;
  return {
    "@context": "https://schema.org",
    "@type": types[page.href] ?? "WebPage",
    "@id": `${url}#page`,
    url,
    name: page.label,
    inLanguage: localeOf[lang],
    isPartOf: { "@id": `${site.url}/#site` },
    about: { "@id": services.some((s) => s.href === page.href) ? service : `${site.url}/#entreprise` },
    breadcrumb: {
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: pick(lang)("Accueil", "Home"), item: site.url + localize(lang, "/") },
        { "@type": "ListItem", position: 2, name: page.label, item: url },
      ],
    },
  };
}

/** Écrit dans le HTML à la construction : la mise en page commune, elle, ne connaît pas l'adresse. */
export function PageJsonLd() {
  const data = pageData(useRoute(), useLang().lang);
  return data && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }} />;
}
