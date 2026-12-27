import type { Metadata } from "next";
import { LegalPage, translated, type LegalSection } from "@/components/story/legal";
import Link from "@/components/ui/link";
import { alternates } from "@/lib/page-meta";
import { countryIn, mailHref, phoneIn, site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Legal notice",
  description: "Who publishes the website of Black Alps Transport Sàrl, in Granges, Valais, who hosts it, and the rights on the photos and brands it shows.",
  alternates: alternates("en", "/mentions-legales"),
  robots: { index: true, follow: true },
};

const sections: LegalSection[] = [
  {
    id: "publisher",
    title: "Publisher",
    body: (
      <>
        <p>
          {site.legalName}
          <br />
          {site.address.street}
          <br />
          {site.address.zip} {site.address.city}, {site.address.region}
          <br />
          {countryIn("en")}
        </p>
        <p>
          Phone: <a href={telHref} className="nums whitespace-nowrap">{phoneIn("en")}</a>
          <br />
          Email: <a href={mailHref}>{site.email}</a>
        </p>
      </>
    ),
  },
  {
    id: "hosting",
    title: "Hosting",
    body: (
      <p>
        Vercel Inc.
        <br />
        440 N Barranca Avenue #4133
        <br />
        Covina, CA 91723, United States
        <br />
        <a href="https://vercel.com" target="_blank" rel="noopener noreferrer">vercel.com</a>
      </p>
    ),
  },
  {
    id: "content",
    title: "Content of the site",
    body: (
      <>
        <p>
          We keep these pages up to date with care, but a mistake is always possible. Distances, times and altitude profiles
          are approximate: they do not take traffic or weather into account.
        </p>
        <p>A request sent through the site is not a confirmation. The ride is booked once we have confirmed it to you.</p>
      </>
    ),
  },
  {
    id: "photos",
    title: "Photos, texts and logo",
    body: (
      <p>
        The photos, the texts and the logo of this site are protected by copyright. Before you use them, ask for our
        written permission.
      </p>
    ),
  },
  {
    id: "brands",
    title: "Brands mentioned",
    body: (
      <p>
        Mercedes-Benz is a trademark of Mercedes-Benz Group AG. We mention it to describe our vehicles. The other brands
        mentioned belong to their respective owners.
      </p>
    ),
  },
  {
    id: "links",
    title: "Links to other sites",
    body: <p>We do not control the sites we link to. Their publishers are responsible for their content.</p>,
  },
  {
    id: "data",
    title: "Personal data",
    body: (
      <p>
        How we handle your data is explained in our <Link href="/privacy">privacy policy</Link>.
      </p>
    ),
  },
  {
    id: "law",
    title: "Applicable law",
    body: <p>Swiss law applies to this site.</p>,
  },
];

export default function LegalNoticePage() {
  return (
    <LegalPage
      lang="en"
      title="Legal notice"
      lead="Who publishes this site, who hosts it and what you may reuse from it."
      updated={translated}
      sections={sections}
    />
  );
}
