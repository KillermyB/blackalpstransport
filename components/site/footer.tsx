import Link from "next/link";
import { GrangesSky } from "@/components/sky/granges-sky";
import { Logo } from "@/components/ui/logo";
import { mailHref, mainNav, services, site, telHref, whatsappHref } from "@/lib/site";

const link = "inline-flex min-h-11 items-center text-neige/80 transition-colors duration-200 hover:text-white lg:pointer-fine:min-h-9";

export function Footer() {
  return (
    <footer className="bg-laque pb-[calc(7rem+env(safe-area-inset-bottom))] text-neige sm:pb-10">
      <GrangesSky />
      <div className="wrap">
        <div className="grid grid-cols-[1.25fr_1fr] gap-x-6 gap-y-10 pb-14 pt-16 sm:gap-x-12 lg:pt-20 lg:grid-cols-[1.3fr_1fr_0.8fr_auto]">
          <div className="max-sm:col-span-2">
            <Logo size="large" title="Black Alps Transport" className="h-auto w-[15rem]" />
            <p className="mt-5 max-w-[30ch] text-brume">
              Entreprise familiale de transport avec chauffeur, à Granges en Valais.
            </p>
            <ul className="mt-5">
              <li><a className={link} href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram<span className="ml-2 text-brume">{site.instagramHandle}</span></a></li>
              <li><a className={link} href={site.facebook} target="_blank" rel="noopener noreferrer">Facebook</a></li>
            </ul>
          </div>
          <nav aria-label="Services">
            <h2 className="font-medium">Services</h2>
            <ul className="mt-3">
              {services.map((s) => <li key={s.href}><Link className={link} href={s.href}>{s.label}</Link></li>)}
            </ul>
          </nav>
          <nav aria-label="Entreprise">
            <h2 className="font-medium">Entreprise</h2>
            <ul className="mt-3">
              {mainNav.map((n) => <li key={n.href}><Link className={link} href={n.href}>{n.label}</Link></li>)}
            </ul>
          </nav>
          <div className="max-sm:col-span-2">
            <h2 className="font-medium">Nous joindre</h2>
            <ul className="mt-3">
              <li><a className={`${link} nums`} href={telHref}>{site.phone}</a></li>
              <li><a className={link} href={whatsappHref()} target="_blank" rel="noopener noreferrer">WhatsApp</a></li>
              <li><a className={`${link}`} href={mailHref}>{site.email}</a></li>
              <li>
                <a className={`${link} py-1.5 leading-snug`} href={site.maps} target="_blank" rel="noopener noreferrer">
                  {site.address.street}<br />{site.address.zip} {site.address.city}
                </a>
              </li>
            </ul>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-t border-neige/12 pt-6 text-[0.9063rem] text-brume">
          <p className="mr-auto">© {site.legalName}</p>
          <Link className={link} href="/privacy">Protection des données</Link>
          <Link className={link} href="/mentions-legales">Mentions légales</Link>
        </div>
      </div>
    </footer>
  );
}
