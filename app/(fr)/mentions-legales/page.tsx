import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { LegalPage, type LegalSection } from "@/components/story/legal";
import { alternates } from "@/lib/page-meta";
import { mailHref, site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Mentions légales",
  description:
    "Éditeur du site Black Alps Transport Sàrl, à Granges en Valais, hébergement, droits d’auteur sur les photos et marques citées.",
  alternates: alternates("fr", "/mentions-legales"),
  robots: { index: true, follow: true },
};

const sections: LegalSection[] = [
  {
    id: "editeur",
    title: "Éditeur du site",
    body: (
      <>
        <p>
          {site.legalName}
          <br />
          {site.address.street}
          <br />
          {site.address.zip} {site.address.city}, {site.address.region}
          <br />
          {site.address.country}
        </p>
        <p>
          Téléphone&nbsp;: <a href={telHref} className="nums whitespace-nowrap">{site.phone}</a>
          <br />
          E-mail&nbsp;: <a href={mailHref}>{site.email}</a>
        </p>
      </>
    ),
  },
  {
    id: "hebergement",
    title: "Hébergement",
    body: (
      <p>
        Vercel Inc.
        <br />
        440 N Barranca Avenue #4133
        <br />
        Covina, CA 91723, États-Unis
        <br />
        <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">vercel.com</a>
      </p>
    ),
  },
  {
    id: "contenu-du-site",
    title: "Contenu du site",
    body: (
      <>
        <p>
          Nous tenons ces pages à jour avec soin, mais une erreur reste possible. Les distances, les durées et les profils
          d’altitude sont indicatifs&nbsp;: ils ne tiennent pas compte du trafic ni de la météo.
        </p>
        <p>
          Une demande envoyée par le site ne vaut pas confirmation. Le trajet est réservé une fois que nous vous l’avons confirmé.
        </p>
      </>
    ),
  },
  {
    id: "photos",
    title: "Photos, textes et logo",
    body: (
      <p>
        Les photos, les textes et le logo de ce site sont protégés par le droit d’auteur. Avant de les reprendre, demandez
        notre accord par écrit.
      </p>
    ),
  },
  {
    id: "marques",
    title: "Marques citées",
    body: (
      <p>
        Mercedes-Benz est une marque de Mercedes-Benz Group AG. Nous la citons pour décrire nos véhicules. Les autres marques citées
        appartiennent à leurs propriétaires respectifs.
      </p>
    ),
  },
  {
    id: "liens",
    title: "Liens vers d’autres sites",
    body: <p>Nous ne contrôlons pas les sites vers lesquels nous renvoyons. Leur contenu relève de leurs éditeurs.</p>,
  },
  {
    id: "donnees",
    title: "Données personnelles",
    body: (
      <p>
        Le traitement de vos données est expliqué dans la page <Link href="/privacy">Protection des données</Link>.
      </p>
    ),
  },
  {
    id: "droit",
    title: "Droit applicable",
    body: <p>Le droit suisse s’applique à ce site.</p>,
  },
];

export default function LegalNoticePage() {
  return (
    <LegalPage
      lang="fr"
      title="Mentions légales"
      lead="Qui publie ce site, qui l’héberge et ce que vous pouvez en reprendre."
      updated="Dernière mise à jour&nbsp;: décembre 2026"
      sections={sections}
    />
  );
}
