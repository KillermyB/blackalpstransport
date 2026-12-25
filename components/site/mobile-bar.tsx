"use client";

import { MessageCircle, Phone } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { telHref, whatsappHref } from "@/lib/site";

/** Barre d'action fixe sur téléphone, absente de la page de réservation. Elle s'efface devant
    une section qui porte déjà les mêmes boutons, marquée `data-own-actions`. */
export function MobileBar() {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [doubled, setDoubled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const own = document.querySelector("[data-own-actions]");
    if (!own) return;
    const io = new IntersectionObserver(([entry]) => setDoubled(entry.isIntersecting), { rootMargin: "-50% 0px -40% 0px" });
    io.observe(own);
    return () => {
      io.disconnect();
      setDoubled(false);
    };
  }, [pathname]);
  if (pathname.startsWith("/reservation") || pathname.startsWith("/demande")) return null;
  const item = "flex h-12 items-center justify-center gap-2 rounded-control text-[0.9688rem] font-medium active:scale-[0.98] transition-transform duration-150";
  return (
    <nav
      aria-label="Contact et réservation"
      className={`mobile-bar fixed inset-x-0 bottom-0 z-40 border-t border-neige/10 bg-laque px-[max(0.75rem,env(safe-area-inset-left))] pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] text-neige transition-[transform,visibility] duration-300 ease-route sm:hidden ${
        scrolled && !doubled ? "visible" : "invisible translate-y-full"
      }`}
    >
      <div className="grid grid-cols-[3rem_3rem_1fr] gap-2">
        <a href={telHref} aria-label="Appeler Black Alps Transport" className={`${item} border border-neige/20`}>
          <Phone aria-hidden size={20} strokeWidth={1.5} />
        </a>
        <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" aria-label="Écrire sur WhatsApp" className={`${item} border border-neige/20`}>
          <MessageCircle aria-hidden size={20} strokeWidth={1.5} />
        </a>
        <Link href="/reservation" className={`${item} bg-neige text-laque`}>Réserver un trajet</Link>
      </div>
    </nav>
  );
}
