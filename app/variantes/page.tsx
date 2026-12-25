import type { Metadata } from "next";
import Link from "next/link";
import { variants } from "@/components/variants/list";
import { Previews } from "@/components/variants/previews";

export const metadata: Metadata = { title: "Variantes du hero", robots: { index: false, follow: false } };

export default function VariantsPage() {
  return (
    <section className="bg-laque text-neige">
      <div className="wrap pb-24 pt-32 lg:pt-40">
        <h1 className="display-xl">Choisir le hero</h1>
        <p className="lead mt-5 max-w-[48ch] text-neige/80">Cliquez sur un aperçu pour voir la page entière. La barre du bas passe d’une variante à l’autre.</p>
        <ul className="mt-14 grid gap-x-8 gap-y-14 md:grid-cols-2">
          {variants.map((v, i) => (
            <li key={v.id}>
              <Link href={`/variantes/${v.id}`} className="group block">
                <Previews id={v.id} />
                <span className="display-md mt-5 block underline decoration-transparent underline-offset-4 transition-colors duration-200 group-hover:decoration-neige">{i ? `${i}. ` : ""}{v.name}</span>
                <span className="mt-1 block text-brume">{v.text}</span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
