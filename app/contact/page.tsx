import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import { Granges } from "@/components/contact/granges";
import { GrangesMap } from "@/components/contact/map";
import { ContactOpening } from "@/components/contact/opening";
import { isConfigured } from "@/lib/booking/google";
import { isEmailConfigured } from "@/lib/email/resend";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Contact à Granges, Valais",
  description:
    "Black Alps Transport, Route du Canal Neuf 33, 3977 Granges, Valais. Téléphone et WhatsApp au 079 268 02 03, e-mail ou formulaire.",
  alternates: { canonical: `${site.url}/contact` },
};

/** Toute la page sert à joindre l'entreprise : la barre du téléphone n'a rien à y ajouter. */
export default function ContactPage() {
  return (
    <div data-own-actions>
      <ContactOpening />
      <Granges />
      <GrangesMap />
      <section className="bg-neige">
        <div className="wrap section-y">
          <ContactForm linked={isConfigured() || isEmailConfigured()} />
        </div>
      </section>
    </div>
  );
}
