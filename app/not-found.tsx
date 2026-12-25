import type { Metadata } from "next";
import Link from "next/link";
import { ButtonLink } from "@/components/ui/button";
import { RidgeMark } from "@/components/ui/ridge";

export const metadata: Metadata = { title: "Page introuvable" };

const links = [
  { href: "/flotte", label: "La flotte" },
  { href: "/voyage-et-loisirs", label: "Voyage et loisirs" },
  { href: "/business-et-vip", label: "Business et VIP" },
  { href: "/transport-handicap-et-seniors", label: "Handicap et seniors" },
  { href: "/transport-sur-mesure", label: "Transport sur mesure" },
  { href: "/contact", label: "Contact" },
];

export default function NotFound() {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap flex min-h-[min(100svh,56rem)] flex-col justify-end pb-16 pt-36 lg:pb-24">
        <RidgeMark className="mb-12 h-auto w-full max-w-[44rem] lg:mb-16" />
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <h1 className="display-xl max-w-[14ch]">Cette route ne mène nulle part</h1>
            <p className="lead mt-6 max-w-[44ch] text-neige/80">
              La page a changé d’adresse ou n’existe pas. Vous pouvez repartir de l’accueil ou réserver votre trajet.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <ButtonLink href="/" variant="snow">Retour à l’accueil</ButtonLink>
              <ButtonLink href="/reservation" variant="ghost">Réserver un trajet</ButtonLink>
            </div>
          </div>
          <nav aria-label="Pages utiles" className="lg:col-span-4 lg:col-start-9">
            <ul className="border-t border-neige/15">
              {links.map((l) => (
                <li key={l.href} className="border-b border-neige/15">
                  <Link href={l.href} className="flex min-h-13 items-center text-neige/85 transition-colors duration-200 hover:text-white">
                    {l.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>
      </div>
    </section>
  );
}
