import { Contact } from "lucide-react";
import type { ReactNode } from "react";
import { cardHref } from "@/components/contact/vcard";
import { buttonClass, ButtonLink } from "@/components/ui/button";
import { pick, type Lang } from "@/lib/i18n";
import { mailHref, phoneIn, site, telHref, whatsappHref } from "@/lib/site";
import "./contact.css";

/** Ouverture : le numéro occupe toute la largeur, le reste tient en une liste. */
export function ContactOpening({ lang }: { lang: Lang }) {
  const t = pick(lang);
  // « 079 268 » et « 02 03 », ou « +41 79 » et « 268 02 03 » : deux lignes sur téléphone, une seule ensuite.
  const [area, first, ...rest] = phoneIn(lang).split(/\s/);
  return (
    <section className="bg-laque text-neige">
      <div className="wrap pb-10 pt-28 sm:pt-32 lg:pb-16 lg:pt-36">
        <div className="flex flex-wrap items-end justify-between gap-x-12 gap-y-5">
          <h1 className="display-lg">
            {t("Contacter", "Contact")} <br className="max-sm:hidden" />Black&nbsp;Alps Transport
          </h1>
          <ButtonLink href="/reservation" variant="ghost" className="max-sm:hidden">{t("Réserver un trajet", "Book a ride")}</ButtonLink>
        </div>

        <h2 className="sr-only">{t("Nous joindre directement", "Reach us directly")}</h2>
        <div className="@container mt-7 sm:mt-10 lg:mt-12">
          <a
            href={telHref}
            className={`big-number nums -ml-[0.035em] block w-fit font-[340] leading-[0.94] tracking-[-0.045em] [font-stretch:125%] sm:leading-none ${t("text-[23.5cqw] sm:text-[13.5cqw]", "text-[18cqw] sm:text-[10.8cqw]")}`}
          >
            <span className="sr-only">{t("Appeler le", "Call")} </span>
            <span>{`${area} ${first} `}</span>
            <br aria-hidden className="sm:hidden" />
            <span className="whitespace-nowrap">{rest.join(" ")}</span>
          </a>
        </div>

        {/* Une vraie fiche : sur un téléphone, elle s'ouvre dans les contacts. */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 sm:mt-8">
          <a href={cardHref(lang)} className={buttonClass("ghost", "max-sm:w-full")}>
            <Contact aria-hidden size={18} strokeWidth={1.5} /> {t("Enregistrer le contact", "Save to contacts")}
          </a>
        </div>

        <dl className="mt-7 border-t border-neige/25 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-x-12 lg:flex lg:justify-between lg:gap-x-8">
          <Way label="WhatsApp" href={whatsappHref()} external>{t("Écrire au même numéro", "Same number")}</Way>
          <Way label="E-mail" href={mailHref}>{site.email}</Way>
          <Way label="Instagram" href={site.instagram} external>{site.instagramHandle}</Way>
          <Way label={t("Adresse", "Address")} href={site.maps} external>
            {site.address.street} <br />{`${site.address.zip} ${site.address.city}`}
          </Way>
        </dl>

        <ButtonLink href="/reservation" variant="snow" className="mt-8 w-full sm:hidden">{t("Réserver un trajet", "Book a ride")}</ButtonLink>
      </div>
    </section>
  );
}

function Way({ label, href, external, children }: { label: string; href: string; external?: boolean; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] max-[22rem]:grid-cols-[4.75rem_1fr] max-[22rem]:text-[0.9375rem] items-baseline border-b border-neige/15 py-1 sm:block sm:py-4 lg:border-0 lg:pb-0">
      <dt className="small text-brume">{label}</dt>
      <dd className="flex items-start max-sm:[overflow-wrap:anywhere]">
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="inline-flex min-h-11 items-center py-1.5 leading-snug sm:items-start"
        >
          <span className="nav-label">{children}</span>
        </a>
      </dd>
    </div>
  );
}
