import Link from "@/components/ui/link";
import type { ReactNode } from "react";
import { logoPaths } from "@/components/ui/logo";
import { Versant } from "@/components/versant/versant";
import { pick, type Lang } from "@/lib/i18n";
import { mailHref, mainNavIn, phoneIn, servicesIn, site, telHref, whatsappHref } from "@/lib/site";
import { LangLink } from "./lang-link";
import "./footer.css";

const row = "inline-flex min-h-11 min-w-11 items-center py-1.5 leading-[1.3] lg:pointer-fine:min-h-9";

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

/** Le logo en acier se dresse au milieu du nom, écrit de marge à marge : à sa gauche, de quoi joindre l'entreprise ; à sa droite, les pages. */
export function Footer({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <footer className="site-footer bg-laque pb-[calc(6.5rem+env(safe-area-inset-bottom))] text-neige sm:pb-8 lg:pb-5">
      <div className="wrap">
        <div className="foot">
          <Versant className="foot-steel" />
          <div className="foot-reach">
            <h2 className={heading}>{t("Nous joindre", "Contact us")}</h2>
            <a href={telHref} className="nums foot-phone mt-2 inline-flex min-h-11 items-center whitespace-nowrap">
              <span className="nav-label"><span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}</span>
            </a>
            <ul className="mt-1">
              <Item href={whatsappHref()}>WhatsApp</Item>
              <Item href={mailHref}>{site.email}</Item>
              <Item href={site.maps}>{site.address.street}, {site.address.zip}&nbsp;{site.address.city}</Item>
            </ul>
            <ul className="flex gap-x-7">
              <Item href={site.instagram}>Instagram</Item>
              <Item href={site.facebook}>Facebook</Item>
            </ul>
          </div>
          <div className="foot-links">
            <nav aria-label="Services">
              <h2 className={heading}>Services</h2>
              <ul className="mt-2">{servicesIn(lang).map((s) => <Item key={s.href} href={s.href}>{s.label}</Item>)}</ul>
            </nav>
            <nav aria-label={t("Entreprise", "Company")}>
              <h2 className={heading}>{t("Entreprise", "Company")}</h2>
              <ul className="mt-2">{mainNavIn(lang).map((n) => <Item key={n.href} href={n.href}>{n.label}</Item>)}</ul>
            </nav>
          </div>
        </div>

        <Link href="/" aria-label={t("Black Alps Transport, accueil", "Black Alps Transport, home")} className="foot-name block">
          <svg viewBox={logoPaths.wordmark.viewBox} className="h-auto w-full" fill="currentColor" aria-hidden="true"><path d={logoPaths.wordmark.name} /></svg>
        </Link>

        <div className="mt-6 flex flex-wrap items-baseline gap-x-7 gap-y-1 text-[0.9375rem] text-brume lg:mt-5">
          <p>© {site.legalName}</p>
          <ul className="flex flex-wrap gap-x-7 lg:ml-auto">
            <li><LangLink full className={row} /></li>
            <Item href="/privacy">{t("Protection des données", "Privacy")}</Item>
            <Item href="/mentions-legales">{t("Mentions légales", "Legal notice")}</Item>
          </ul>
        </div>
      </div>
    </footer>
  );
}
