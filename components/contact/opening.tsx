import { Contact } from "lucide-react";
import type { ReactNode } from "react";
import { CopyButton } from "@/components/contact/copy";
import { CallCode } from "@/components/contact/qr";
import { cardHref } from "@/components/contact/vcard";
import { buttonClass, ButtonLink } from "@/components/ui/button";
import { mailHref, site, telHref, whatsappHref } from "@/lib/site";

/** « 079 268 » et « 02 03 » : deux lignes sur téléphone, une seule ensuite. */
const [area, first, ...rest] = site.phone.split(" ");
const phoneAbroad = `${site.phoneIntl.slice(0, 3)} ${site.phone.slice(1)}`;

/** Ouverture : le numéro occupe toute la largeur, le reste tient en une liste. */
export function ContactOpening() {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap pb-14 pt-28 sm:pt-32 lg:pb-72 lg:pt-36">
        <div className="grid gap-x-12 gap-y-4 lg:grid-cols-12 lg:items-end">
          <h1 className="display-lg lg:col-span-7">
            Contacter <br className="max-sm:hidden" />Black&nbsp;Alps Transport
          </h1>
          <div className="lg:col-span-4 lg:col-start-9">
            <p className="max-w-[38ch] text-neige/80">
              Appelez-nous, ou écrivez-nous. Pour demander un trajet, vous pouvez aussi réserver en ligne.
            </p>
            <ButtonLink href="/reservation" variant="ghost" className="mt-5 max-sm:hidden">Réserver un trajet</ButtonLink>
          </div>
        </div>

        <h2 className="sr-only">Nous joindre directement</h2>
        <div className="@container mt-7 sm:mt-10 lg:mt-12">
          <a
            href={telHref}
            className="nums -ml-[0.035em] block w-fit font-[340] leading-[0.94] tracking-[-0.045em] [font-stretch:125%] text-[24cqw] sm:whitespace-nowrap sm:text-[13.5cqw] sm:leading-none underline decoration-transparent decoration-[0.02em] underline-offset-[0.12em] transition-colors duration-200 hover:decoration-neige"
          >
            <span className="sr-only">Appeler le </span>
            <span className="whitespace-nowrap">{area} {first}</span>{" "}
            <br aria-hidden className="sm:hidden" />
            <span className="whitespace-nowrap">{rest.join(" ")}</span>
          </a>
        </div>

        {/* Une vraie fiche : sur un téléphone, elle s'ouvre dans les contacts. */}
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 sm:mt-8">
          <a href={cardHref} className={buttonClass("ghost", "max-sm:w-full")}>
            <Contact aria-hidden size={18} strokeWidth={1.5} /> Enregistrer le contact
          </a>
          {/* Avec l'indicatif : le numéro collé marche aussi depuis l'étranger. */}
          <CopyButton value={phoneAbroad} label="Copier le numéro" done="Numéro copié" className="max-sm:hidden" />
        </div>

        <dl className="mt-7 border-t border-neige/25 sm:mt-8 sm:grid sm:grid-cols-2 sm:gap-x-12 lg:flex lg:justify-between lg:gap-x-8">
          <Way label="WhatsApp" href={whatsappHref()} external>Écrire au même numéro</Way>
          <Way label="E-mail" href={mailHref} after={<CopyButton compact value={site.email} label="Copier l’adresse e-mail" done="Adresse e-mail copiée" className="-mt-1 max-sm:hidden" />}>
            {site.email}
          </Way>
          <Way label="Instagram" href={site.instagram} external>{site.instagramHandle}</Way>
          <Way label="Adresse" href={site.maps} external>
            {site.address.street}<br />{site.address.zip} {site.address.city}
          </Way>
        </dl>

        {/* Dans le noir que laisse la photo, à gauche. Seulement là où l'on ne peut pas appeler : grand écran et souris. */}
        <div className="relative hidden lg:pointer-fine:block">
          <div className="absolute left-0 top-12 flex w-[calc(34vw-max(0px,(100vw-88rem)/2)-clamp(1.25rem,4vw,4rem)-2rem)] items-center gap-5">
            <CallCode label={`QR code\u00A0: appeler le ${site.phone}`} className="w-37 shrink-0" />
            <p className="max-w-[17ch] leading-snug text-neige/80">Pour appeler, visez ce code avec votre téléphone.</p>
          </div>
        </div>
        <ButtonLink href="/reservation" variant="snow" className="mt-8 w-full sm:hidden">Réserver un trajet</ButtonLink>
      </div>
    </section>
  );
}

function Way({ label, href, external, after, children }: { label: string; href: string; external?: boolean; after?: ReactNode; children: ReactNode }) {
  return (
    <div className="grid grid-cols-[5.5rem_1fr] max-[22rem]:grid-cols-[4.75rem_1fr] max-[22rem]:text-[0.9375rem] items-baseline border-b border-neige/15 py-1 sm:block sm:py-4 lg:border-0 lg:pb-0">
      <dt className="small text-brume">{label}</dt>
      <dd className="flex items-start">
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className="inline-flex min-h-11 items-center py-1.5 leading-snug underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:decoration-neige sm:items-start"
        >
          <span>{children}</span>
        </a>
        {after}
      </dd>
    </div>
  );
}
