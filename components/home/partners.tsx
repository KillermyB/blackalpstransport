import Image from "next/image";
import { pick, type Lang } from "@/lib/i18n";

/**
 * Logos d'une seule encre, comme le reste du site. Favela : le tracé de leur propre site.
 * HEG : redessiné d'après la photo de profil Instagram de l'association (bleu à l'origine).
 * Le dessin de Favela est tout en largeur, celui de la HEG tout rond : les tailles sont
 * réglées à l'œil pour qu'ils aient le même poids.
 */
const partners: { name: [fr: string, en: string]; href: string; logo: string; width: number; height: number; size: string }[] = [
  {
    name: ["Favela, bar à Sierre", "Favela, a bar in Sierre"],
    href: "https://www.favelabarsierre.ch",
    logo: "/partenaires/favela.svg",
    width: 808,
    height: 179,
    size: "w-64 lg:w-80",
  },
  {
    name: ["L’association des étudiants de la HEG Sierre", "The student association of HEG Sierre"],
    href: "https://www.instagram.com/ae_heg/",
    logo: "/partenaires/ae-heg-sierre.svg",
    width: 1333,
    height: 1347,
    size: "w-36 lg:w-40",
  },
];

export function Partners({ lang }: { lang: Lang }) {
  const t = pick(lang);
  return (
    <section aria-labelledby="partenaires-titre" className="bg-givre">
      <div className="wrap grid gap-x-6 gap-y-8 py-12 md:grid-cols-12 md:items-center lg:py-16">
        <h2 id="partenaires-titre" className="text-granit md:col-span-3 lg:col-span-2">{t("Nos partenaires", "Our partners")}</h2>
        {/* Au survol d'un logo, l'autre s'efface. */}
        <ul className="flex flex-wrap items-center gap-x-16 gap-y-10 md:col-span-9 lg:col-span-10 lg:gap-x-28 [@media(hover:hover)]:has-[a:hover]:[&_a:not(:hover)]:opacity-30">
          {partners.map((p) => (
            <li key={p.href}>
              <a href={p.href} target="_blank" rel="noopener noreferrer" className="block transition-opacity duration-200">
                <Image src={p.logo} alt={t(...p.name)} width={p.width} height={p.height} unoptimized className={`h-auto ${p.size}`} />
                <span className="sr-only">{t(" (nouvel onglet)", " (new tab)")}</span>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
