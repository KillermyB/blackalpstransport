import type { Metadata } from "next";
import { ContactForm } from "@/components/contact/contact-form";
import { Granges } from "@/components/contact/granges";
import { GrangesMap } from "@/components/contact/map";
import { ContactOpening } from "@/components/contact/opening";

export const metadata: Metadata = {
  title: "Contact à Granges, Valais",
  description:
    "Appelez Black Alps Transport au 079 268 02 03, écrivez par WhatsApp, par e-mail ou avec le formulaire. Route du Canal Neuf 33, 3977 Granges, Valais.",
  alternates: { canonical: "/contact" },
};

export default function ContactPage() {
  return (
    <>
      <ContactOpening />
      <Granges />
      <GrangesMap />
      <section className="bg-neige">
        <div className="wrap section-y">
          <ContactForm />
        </div>
      </section>
    </>
  );
}
