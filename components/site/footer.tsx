import Image from "next/image";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { logo } from "@/lib/media";
import { mailHref, mainNav, services, site, telHref, whatsappHref } from "@/lib/site";

const link = "inline-flex min-h-11 items-center text-neige/80 transition-colors duration-200 hover:text-white sm:min-h-9";

export function Footer() {
  return (
    <footer className="bg-laque pb-28 text-neige sm:pb-10">
      <div className="wrap">
        <div className="grid gap-x-12 gap-y-10 border-t border-neige/12 py-14 sm:grid-cols-2 lg:grid-cols-[1.3fr_1fr_0.8fr_auto]">
          <div>
            <Image src={logo.src} alt="Black Alps Transport" width={logo.width} height={logo.height} sizes="180px" className="h-[72px] w-auto" />
            <p className="mt-5 max-w-[30ch] text-brume">
              Entreprise familiale de transport avec chauffeur, à Granges en Valais.
            </p>
            <ButtonLink href="/reservation" variant="snow" className="mt-6">Réserver un trajet</ButtonLink>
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
              <li><a className={link} href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram</a></li>
              <li><a className={link} href={site.facebook} target="_blank" rel="noopener noreferrer">Facebook</a></li>
            </ul>
          </nav>
          <div>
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
          <p className="mr-auto">© {new Date().getFullYear()} {site.legalName}</p>
          <Link className={link} href="/privacy">Protection des données</Link>
          <Link className={link} href="/mentions-legales">Mentions légales</Link>
        </div>
      </div>
    </footer>
  );
}
