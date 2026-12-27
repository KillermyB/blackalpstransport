import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import { Granges } from "@/components/contact/granges";
import { GrangesMap } from "@/components/contact/map";
import { ContactOpening } from "@/components/contact/opening";
import { isConfigured } from "@/lib/booking/google";
import { isEmailConfigured } from "@/lib/email/resend";
import { pick, type Lang } from "@/lib/i18n";
import { alternates } from "@/lib/page-meta";

export const contactMeta = (lang: Lang): Metadata => ({
  title: pick(lang)("Contact à Granges, Valais", "Contact, Granges, Valais"),
  description: pick(lang)(
    "Black Alps Transport, Route du Canal Neuf 33, 3977 Granges, Valais. Téléphone et WhatsApp au 079 268 02 03, e-mail ou formulaire.",
    "Black Alps Transport, Route du Canal Neuf 33, 3977 Granges, Valais, Switzerland. Phone and WhatsApp on +41 79 268 02 03, e-mail or form.",
  ),
  alternates: alternates(lang, "/contact"),
});

/** Toute la page sert à joindre l'entreprise : la barre du téléphone n'a rien à y ajouter. */
export function ContactPage({ lang }: { lang: Lang }) {
  return (
    <div data-own-actions>
      <ContactOpening lang={lang} />
      <Granges lang={lang} />
      <GrangesMap />
      <section className="bg-neige">
        <div className="wrap section-y">
          <ContactForm linked={isConfigured() || isEmailConfigured()} />
        </div>
      </section>
    </div>
  );
}
