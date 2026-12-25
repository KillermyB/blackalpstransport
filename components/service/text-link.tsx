import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

/** Lien discret vers une page voisine ou une réservation préremplie. */
export function TextLink({ href, className = "", children }: { href: string; className?: string; children: ReactNode }) {
  return (
    <Link
      href={href}
      className={`group inline-flex min-h-11 items-center gap-2 font-medium underline decoration-current/35 underline-offset-[6px] transition-colors duration-200 ease-route hover:decoration-current ${className}`}
    >
      {children}
      <ArrowRight aria-hidden size={18} strokeWidth={1.5} className="shrink-0 transition-transform duration-200 ease-route group-hover:translate-x-0.5" />
    </Link>
  );
}
