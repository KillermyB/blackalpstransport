"use client";

import { MessageCircle, Phone } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useState } from "react";
import { telHref, whatsappHref } from "@/lib/site";
import { bookingHref } from "./booking-href";
import { useLang, useRoute } from "./lang";

/** Barre d'action fixe sur téléphone, absente de la page de réservation. Elle s'efface tant qu'un
    bloc qui a ses propres boutons, marqué `data-own-actions`, est sous les yeux. */
export function MobileBar() {
  const pathname = useRoute();
  const { t } = useLang();
  const [scrolled, setScrolled] = useState(false);
  const [doubled, setDoubled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 320);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => {
    const seen = new Set<Element>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) if (e.isIntersecting) seen.add(e.target); else seen.delete(e.target);
        setDoubled(seen.size > 0);
      },
      // Quand le bloc arrive au tiers bas de l'écran, et jusqu'à ce qu'il passe sous l'en-tête.
      { rootMargin: "-15% 0px -30% 0px" },
    );
    document.querySelectorAll("[data-own-actions]").forEach((el) => io.observe(el));
    return () => {
      io.disconnect();
      setDoubled(false);
    };
  }, [pathname]);
  if (pathname.startsWith("/reservation") || pathname.startsWith("/demande")) return null;
  const item = "flex h-12 items-center justify-center gap-2 rounded-control text-[0.9688rem] font-medium active:scale-[0.98] transition-transform duration-150";
  return (
    <nav
      aria-label={t("Contact et réservation", "Contact and booking")}
      className={`mobile-bar fixed inset-x-0 bottom-0 z-40 border-t border-neige/10 bg-laque px-[max(0.75rem,env(safe-area-inset-left))] pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] text-neige transition-[translate,visibility] duration-300 ease-route sm:hidden ${
        scrolled && !doubled ? "visible" : "invisible translate-y-full"
      }`}
    >
      <div className="grid grid-cols-[3rem_3rem_1fr] gap-2">
        <a href={telHref} aria-label={t("Appeler Black Alps Transport", "Call Black Alps Transport")} className={`${item} border border-neige/20`}>
          <Phone aria-hidden size={20} strokeWidth={1.5} />
        </a>
        <a href={whatsappHref()} target="_blank" rel="noopener noreferrer" aria-label={t("Écrire sur WhatsApp", "Message us on WhatsApp")} className={`${item} border border-neige/20`}>
          <MessageCircle aria-hidden size={20} strokeWidth={1.5} />
        </a>
        <Link href={bookingHref(pathname)} className={`${item} border border-neige bg-neige text-laque focus-visible:outline-neige`}>{t("Réserver un trajet", "Book a ride")}</Link>
      </div>
    </nav>
  );
}
