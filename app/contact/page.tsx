import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { ContactForm } from "@/components/contact/contact-form";
import { CtaBand } from "@/components/site/cta-band";
import { ButtonLink } from "@/components/ui/button";
import { Photo } from "@/components/ui/photo";
import { mailHref, site, telHref, whatsappHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact à Granges, Valais",
  description:
    "Appelez Black Alps Transport au 079 268 02 03, écrivez par WhatsApp, par e-mail ou avec le formulaire. Route du Canal Neuf 33, 3977 Granges, Valais.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <section className="bg-laque text-neige">
        <div className="wrap grid gap-x-16 gap-y-12 pb-16 pt-36 lg:grid-cols-[7fr_5fr] lg:items-end lg:pb-24 lg:pt-44">
          <div>
            <h1 className="display-xl max-w-[16ch]">Contacter Black&nbsp;Alps Transport</h1>
            <p className="lead mt-6 max-w-[48ch] text-neige/80">
              Pour demander un trajet, utilisez la réservation en ligne&nbsp;: vous y indiquez la date, le lieu et le véhicule. Pour toute
              autre question, appelez-nous ou écrivez-nous.
            </p>
            <ButtonLink href="/reservation" variant="snow" className="mt-8">Réserver un trajet</ButtonLink>
          </div>
          <div>
            <h2 className="sr-only">Nous joindre directement</h2>
            <dl className="border-t border-neige/15">
              <Way label="Téléphone" href={telHref} className="nums display-lg">{site.phone}</Way>
              <Way label="WhatsApp" href={whatsappHref()} external>Ouvrir une conversation</Way>
              <Way label="E-mail" href={mailHref} className="break-all text-[1.1875rem]">{site.email}</Way>
              <Way label="Adresse" href={site.maps} external>
                {site.address.street}, {site.address.zip} {site.address.city}
              </Way>
            </dl>
          </div>
        </div>
      </section>

      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-12 gap-y-20 lg:grid-cols-12">
          <div className="relative lg:order-last lg:col-span-6 lg:col-start-7">
            <ContactForm />
          </div>
          <div className="lg:col-span-5">
            <Photo name="s-route" focus="50% 60%" sizes="(max-width: 1023px) 92vw, 38vw" className="aspect-[4/5] rounded-card sm:aspect-[4/3] lg:aspect-square" />
            <h2 className="display-md mt-8">Nous sommes à Granges</h2>
            <p className="mt-3 max-w-[46ch] text-granit">
              Le village est dans la plaine du Rhône, entre Sierre et Sion. Nous roulons en Valais, dans toute la Suisse et
              à l’étranger.
            </p>
            <ButtonLink href={site.maps} variant="outline" className="mt-6">
              Voir l’adresse sur la carte <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
            </ButtonLink>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

function Way({
  label, href, external, className = "text-[1.1875rem] leading-snug", children,
}: { label: string; href: string; external?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className="border-b border-neige/15 py-4">
      <dt className="small text-brume">{label}</dt>
      <dd>
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={`inline-flex min-h-11 items-center underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:decoration-neige ${className}`}
        >
          <span>{children}</span>
        </a>
      </dd>
    </div>
  );
}
