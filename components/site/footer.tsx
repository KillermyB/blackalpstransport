import Link from "next/link";
import type { ReactNode } from "react";
import { GrangesNow } from "@/components/sky/granges-now";
import { LiveLogo } from "@/components/ui/live-logo";
import { mailHref, mainNav, services, site, telHref, whatsappHref } from "@/lib/site";

const row = "inline-flex min-h-11 min-w-11 items-center lg:pointer-fine:min-h-9";

function Item({ href, children }: { href: string; children: ReactNode }) {
  const label = <span className="nav-label">{children}</span>;
  return (
    <li>
      {href.startsWith("/") ? (
        <Link className={row} href={href}>{label}</Link>
      ) : (
        <a className={row} href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{label}</a>
      )}
    </li>
  );
}

const heading = "text-brume";

/** De quoi joindre et trouver l'entreprise d'abord, puis le logo de marge à marge : on parcourt sa crête à la souris. */
export function Footer() {
  return (
    <footer className="site-footer bg-laque pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-neige sm:pb-8">
      <div className="wrap">
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 pt-10 sm:gap-x-12 lg:grid-cols-[minmax(0,2.1fr)_auto_auto_auto] lg:gap-x-10 xl:grid-cols-[calc((100%+3rem)*7/12-3rem)_auto_auto_max-content] xl:justify-between xl:gap-x-12 lg:pt-14">
          <div className="max-lg:col-span-2">
            <h2 className={heading}>Nous joindre</h2>
            <a href={telHref} className="nums display-lg mt-2 inline-block py-1 sm:whitespace-nowrap">
              <span className="nav-label"><span className="sr-only">Appeler le </span>{site.phone}</span>
            </a>
            <ul className="mt-2 flex flex-wrap gap-x-7">
              <Item href={whatsappHref()}>WhatsApp</Item>
              <Item href={mailHref}>{site.email}</Item>
              <Item href={site.maps}>{site.address.street}, {site.address.zip}&nbsp;{site.address.city}</Item>
            </ul>
          </div>
          <nav aria-label="Services">
            <h2 className={heading}>Services</h2>
            <ul className="mt-2">{services.map((s) => <Item key={s.href} href={s.href}>{s.label}</Item>)}</ul>
          </nav>
          <nav aria-label="Entreprise">
            <h2 className={heading}>Entreprise</h2>
            <ul className="mt-2">{mainNav.map((n) => <Item key={n.href} href={n.href}>{n.label}</Item>)}</ul>
          </nav>
          <div className="max-lg:col-span-2">
            <h2 className={heading}>Nous suivre</h2>
            <ul className="mt-2 max-lg:flex max-lg:gap-x-7">
              <Item href={site.instagram}>Instagram</Item>
              <Item href={site.facebook}>Facebook</Item>
            </ul>
          </div>
        </div>

        <LiveLogo size="large" wordmark className="h-auto w-full" linkClassName="mt-14 w-full! lg:mt-20" />

        <div className="mt-6 flex flex-wrap items-baseline gap-x-7 gap-y-1 text-[0.9375rem] text-brume lg:mt-8">
          <p>© {site.legalName}</p>
          <GrangesNow className="min-h-[2lh] max-xl:order-last max-xl:w-full sm:min-h-[1lh]" />
          <ul className="flex flex-wrap gap-x-7 lg:ml-auto">
            <Item href="/privacy">Protection des données</Item>
            <Item href="/mentions-legales">Mentions légales</Item>
          </ul>
        </div>
      </div>
    </footer>
  );
}
