import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import type { ReactNode } from "react";
import { ContactForm } from "@/components/contact/contact-form";
import { CtaBand } from "@/components/site/cta-band";
import { PageHero } from "@/components/site/page-hero";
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
      <PageHero
        title="Appelez, écrivez, nous vous répondons"
        lead={
          <p>
            Pour demander un trajet, passez par la réservation&nbsp;: vous y indiquez la date, le lieu et le véhicule. Pour
            tout le reste, écrivez-nous ici.
          </p>
        }
      >
        <ButtonLink href="/reservation" variant="snow">Réserver un trajet</ButtonLink>
      </PageHero>

      <section className="bg-neige">
        <div className="wrap section-y grid gap-x-12 gap-y-16 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <h2 className="display-md">Nous joindre directement</h2>
            <dl className="mt-6 border-t border-encre/15">
              <Way label="Téléphone" href={telHref} className="nums display-md">{site.phone}</Way>
              <Way label="WhatsApp" href={whatsappHref()} external className="text-[1.1875rem] font-medium">Ouvrir une conversation</Way>
              <Way label="E-mail" href={mailHref} className="break-all text-[1.1875rem] font-medium">{site.email}</Way>
              <Way label="Adresse" href={site.maps} external className="text-[1.1875rem] font-medium leading-snug">
                {site.address.street}, {site.address.zip} {site.address.city}
              </Way>
            </dl>
          </div>
          <div className="relative lg:col-span-6 lg:col-start-7">
            <ContactForm />
          </div>
        </div>
      </section>

      <section className="bg-givre">
        <div className="grid lg:min-h-[44rem] lg:grid-cols-2">
          <Photo name="v-montagnes" sizes="(max-width: 1023px) 100vw, 50vw" className="aspect-[4/5] sm:aspect-[4/3] lg:aspect-auto" />
          <div data-reveal className="flex flex-col justify-center px-[clamp(1.25rem,4vw,4rem)] py-16 lg:py-24 lg:pl-20">
            <h2 className="display-lg max-w-[14ch]">Nous partons de Granges</h2>
            <p className="lead mt-6 max-w-[42ch]">
              Le village est dans la plaine du Rhône, entre Sierre et Sion. Nous roulons en Valais, dans toute la Suisse et
              à l’étranger.
            </p>
            <div className="mt-8">
              <ButtonLink href={site.maps} variant="outline">
                Voir l’adresse sur la carte <ArrowUpRight aria-hidden size={18} strokeWidth={1.5} />
              </ButtonLink>
            </div>
          </div>
        </div>
      </section>

      <CtaBand />
    </>
  );
}

function Way({
  label, href, external, className = "", children,
}: { label: string; href: string; external?: boolean; className?: string; children: ReactNode }) {
  return (
    <div className="border-b border-encre/15 py-5">
      <dt className="small text-granit">{label}</dt>
      <dd>
        <a
          href={href}
          {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
          className={`inline-flex min-h-11 items-center underline decoration-transparent underline-offset-4 transition-colors duration-200 hover:decoration-encre ${className}`}
        >
          <span>{children}</span>
        </a>
      </dd>
    </div>
  );
}
