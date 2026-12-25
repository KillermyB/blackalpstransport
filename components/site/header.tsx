"use client";

import { ChevronDown, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ButtonLink } from "@/components/ui/button";
import { LiveLogo } from "@/components/ui/live-logo";
import { Logo } from "@/components/ui/logo";
import { mainNav, services, site, telHref } from "@/lib/site";

export function Header() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const servicesRef = useRef<HTMLDivElement>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    if (!servicesOpen) return;
    const onDown = (e: PointerEvent) => {
      if (!servicesRef.current?.contains(e.target as Node)) setServicesOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setServicesOpen(false);
        servicesRef.current?.querySelector("button")?.focus();
      }
    };
    const onBack = () => setServicesOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("popstate", onBack);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("popstate", onBack);
    };
  }, [servicesOpen]);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (menuOpen && !d.open) d.showModal();
    if (!menuOpen && d.open) d.close();
    document.documentElement.style.overflow = menuOpen ? "hidden" : "";
    // Le menu plein écran n'existe pas sur ordinateur : il se ferme si la fenêtre s'élargit.
    const wide = window.matchMedia("(min-width: 64rem)");
    const onWide = () => wide.matches && setMenuOpen(false);
    wide.addEventListener("change", onWide);
    const onBack = () => setMenuOpen(false);
    window.addEventListener("popstate", onBack);
    return () => {
      window.removeEventListener("popstate", onBack);
      wide.removeEventListener("change", onWide);
      document.documentElement.style.overflow = "";
    };
  }, [menuOpen]);

  const inServices = services.some((s) => s.href === pathname);
  const linkCls = "inline-flex h-11 items-center rounded-control px-3 text-[0.9688rem] transition-opacity duration-200 hover:opacity-100";
  const current = (href: string) => (pathname === href ? "underline decoration-lueur decoration-2 underline-offset-8" : "opacity-90");

  return (
    <header
      className={`fixed inset-x-0 top-0 z-50 text-neige transition-colors duration-300 forced-colors:bg-[Canvas] ${
        solid || servicesOpen ? "bg-laque" : ""
      }`}
    >
      {/* Voile neutre : le menu reste lisible sur la neige, le ciel ou une façade rouge.
          L’accueil a le sien, sur sa photo. */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-laque/85 via-laque/65 via-45% to-transparent transition-opacity duration-300 ${
          solid || servicesOpen || pathname === "/" ? "opacity-0" : ""
        }`}
      />
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <LiveLogo className="h-[58px] w-auto" linkClassName="shrink-0" />

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          <div
            ref={servicesRef}
            className="relative"
            onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && setServicesOpen(false)}
          >
            <button
              type="button"
              aria-expanded={servicesOpen}
              aria-controls="menu-services"
              onClick={() => setServicesOpen((v) => !v)}
              className={`${linkCls} gap-1.5 ${inServices ? "underline decoration-lueur decoration-2 underline-offset-8" : "opacity-90"}`}
            >
              Services
              <ChevronDown aria-hidden size={16} strokeWidth={1.5} className={`transition-transform duration-200 ${servicesOpen ? "rotate-180" : ""}`} />
            </button>
            <div
              id="menu-services"
              className={`absolute left-0 top-full w-[26rem] origin-top-left rounded-card border border-neige/10 bg-roche p-2 transition-[opacity,transform,visibility] duration-200 ease-route ${
                servicesOpen ? "visible opacity-100" : "invisible -translate-y-1 opacity-0"
              }`}
            >
              <ul>
                {services.map((s) => (
                  <li key={s.href}>
                    <Link
                      href={s.href}
                      onClick={() => setServicesOpen(false)}
                      aria-current={pathname === s.href ? "page" : undefined}
                      className="block rounded-control px-4 py-3 transition-colors duration-150 hover:bg-neige/8"
                    >
                      <span className="block font-medium leading-snug">{s.label}</span>
                      <span className="block text-[0.9063rem] leading-snug text-brume">{s.short}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </div>
          {mainNav.map((n) => (
            <Link key={n.href} href={n.href} aria-current={pathname === n.href ? "page" : undefined} className={`${linkCls} ${current(n.href)}`}>
              {n.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a href={telHref} className="nums hidden h-11 items-center gap-2 px-3 text-[0.9688rem] opacity-90 hover:opacity-100 sm:inline-flex">
            <Phone aria-hidden size={16} strokeWidth={1.5} />
            {site.phone}
          </a>
          <ButtonLink href="/reservation" variant="snow" className="max-sm:hidden">
            Réserver
          </ButtonLink>
          <button
            type="button"
            onClick={() => setMenuOpen(true)}
            aria-label="Ouvrir le menu"
            className="-mr-2 inline-flex size-12 items-center justify-center rounded-control lg:hidden"
          >
            <Menu aria-hidden size={24} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label="Menu"
        onClose={() => setMenuOpen(false)}
        className="m-0 h-dvh max-h-none w-full max-w-none bg-laque text-neige backdrop:bg-laque"
      >
        <div className="wrap flex h-20 items-center justify-between">
          <Logo className="h-[58px] w-auto" />
          <button
            type="button"
            onClick={() => setMenuOpen(false)}
            aria-label="Fermer le menu"
            className="-mr-2 inline-flex size-12 items-center justify-center rounded-control"
          >
            <X aria-hidden size={24} strokeWidth={1.5} />
          </button>
        </div>
        <nav aria-label="Menu mobile" className="wrap pb-10 pt-4">
          <ul className="border-t border-neige/12">
            {[...services, ...mainNav].map((n) => (
              <li key={n.href} className="border-b border-neige/12">
                <Link
                  href={n.href}
                  onClick={() => setMenuOpen(false)}
                  aria-current={pathname === n.href ? "page" : undefined}
                  className="display-md flex min-h-15 items-center py-3"
                >
                  {n.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="mt-8 grid gap-3">
            <ButtonLink href="/reservation" variant="snow" onClick={() => setMenuOpen(false)}>Réserver un trajet</ButtonLink>
            <ButtonLink href={telHref} variant="ghost" className="nums">
              <Phone aria-hidden size={18} strokeWidth={1.5} /> {site.phone}
            </ButtonLink>
          </div>
          <p className="mt-6 flex flex-wrap gap-x-6">
            <a className="inline-flex min-h-11 items-center text-neige/80" href={site.instagram} target="_blank" rel="noopener noreferrer">Instagram</a>
            <a className="inline-flex min-h-11 items-center text-neige/80" href={site.facebook} target="_blank" rel="noopener noreferrer">Facebook</a>
          </p>
        </nav>
      </dialog>
    </header>
  );
}
