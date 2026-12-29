"use client";

import Link from "@/components/ui/link";
import { useLang } from "@/components/site/lang";
import { logoPaths } from "./logo";

/**
 * Le logo de l'en-tête, qui mène à l'accueil ; entre 64 et 84 rem, le menu prend la place de « Transport ». La ligne blanche de la route se trace entre les deux lames au fil de
 * la page. Au survol et au clavier, les lames s'écartent et la route se trace d'un coup. Tout est en CSS (globals.css).
 */
export function LiveLogo({ className = "", linkClassName = "" }: { className?: string; linkClassName?: string }) {
  const { t } = useLang();
  return (
    <Link href="/" aria-label={t("Black Alps Transport, accueil", "Black Alps Transport, home")} className={`live-logo block w-fit ${linkClassName}`}>
      <Drawing size="wide" className={`${className} lg:max-[84rem]:hidden`} />
      <Drawing size="compact" className={`${className} hidden lg:max-[84rem]:block`} />
    </Link>
  );
}

function Drawing({ size, className }: { size: "wide" | "compact"; className: string }) {
  const p = logoPaths[size];
  return (
    <svg viewBox={p.viewBox} className={className} fill="currentColor" overflow="visible" aria-hidden="true">
      <path d={p.left} className="logo-left" />
      <path d={p.right} className="logo-right" />
      {/* Deux tracés : celui du défilement, et celui du survol par-dessus. */}
      {["logo-road", "logo-road logo-road-hover"].map((name) => (
        <path key={name} d={p.road} pathLength={1} className={name} fill="none" stroke="currentColor" strokeWidth={2.6} />
      ))}
      <path d={p.name} />
      {"transport" in p && <path d={p.transport} />}
    </svg>
  );
}
