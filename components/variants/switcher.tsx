import { ArrowLeft, ArrowRight } from "lucide-react";
import Link from "next/link";
import { variants } from "./list";

/** Barre de comparaison, en bas de chaque variante. Absente des aperçus de /variantes. */
export function Switcher({ id }: { id: string }) {
  const i = variants.findIndex((v) => v.id === id);
  const at = (n: number) => variants[(n + variants.length) % variants.length];
  const arrow = "inline-flex size-12 shrink-0 items-center justify-center rounded-control transition-colors duration-200 hover:bg-neige/10";
  return (
    <nav aria-label="Comparer les variantes" className="variant-switcher fixed bottom-4 left-1/2 z-50 flex w-[min(22rem,calc(100vw-2rem))] -translate-x-1/2 items-center rounded-card border border-neige/20 bg-laque p-1 text-neige lg:bottom-auto lg:left-auto lg:right-1 lg:top-1/2 lg:w-auto lg:translate-x-0 lg:-translate-y-1/2 lg:flex-col lg:p-0">
      <Link href={`/variantes/${at(i - 1).id}`} aria-label="Variante précédente" className={arrow}><ArrowLeft aria-hidden size={20} strokeWidth={1.5} /></Link>
      <Link href="/variantes" className="grow py-1 text-center leading-tight">
        <span className="lg:sr-only">
          <span className="block font-medium">{variants[i].name}</span>
          <span className="small block text-brume">{i === 0 ? "Version en ligne" : `Variante ${i} sur ${variants.length - 1}`}</span>
        </span>
        <span aria-hidden className="nums hidden font-medium lg:block">{i}/{variants.length - 1}</span>
      </Link>
      <Link href={`/variantes/${at(i + 1).id}`} aria-label="Variante suivante" className={arrow}><ArrowRight aria-hidden size={20} strokeWidth={1.5} /></Link>
    </nav>
  );
}
