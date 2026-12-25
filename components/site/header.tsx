"use client";

import { ChevronDown, Menu, Phone, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { ButtonLink } from "@/components/ui/button";
import { LiveLogo } from "@/components/ui/live-logo";
import { Logo } from "@/components/ui/logo";
import { mainNav, services, site, telHref } from "@/lib/site";

const social = [
  { href: site.instagram, label: "Instagram" },
  { href: site.facebook, label: "Facebook" },
];

const internal = (e: MouseEvent) => (e.target as Element).closest('a[href^="/"]');

/** Ouvre et ferme le menu sans JavaScript, là où le navigateur connaît ces attributs. */
const invoke = (command: "show-modal" | "close") => ({ command, commandfor: "menu" });

export function Header() {
  const pathname = usePathname();
  const [solid, setSolid] = useState(false);
  const servicesRef = useRef<HTMLDetailsElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);

  const closeServices = () => servicesRef.current?.removeAttribute("open");
  const closeMenu = () => menuRef.current?.close();

  useEffect(() => {
    const onScroll = () => setSolid(window.scrollY > 24);
    onScroll();
    const onDown = (e: PointerEvent) => {
      if (!servicesRef.current?.contains(e.target as Node)) closeServices();
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape" || !servicesRef.current?.open) return;
      closeServices();
      servicesRef.current.querySelector("summary")?.focus();
    };
    // Un lien vers la page déjà ouverte (logo, menus, pied de page) remonte en haut, ce que Next ne fait pas.
    const onClick = (e: globalThis.MouseEvent) => {
      const a = e.target instanceof Element && e.target.closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target || e.ctrlKey || e.metaKey || e.shiftKey || a.href !== location.href.split("#")[0]) return;
      window.scrollTo({ top: 0 });
    };
    const onBack = () => {
      closeServices();
      closeMenu();
    };
    // Le menu plein écran n'existe pas sur ordinateur : il se ferme si la fenêtre s'élargit.
    const wide = window.matchMedia("(min-width: 64rem)");
    window.addEventListener("scroll", onScroll, { passive: true });
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    document.addEventListener("click", onClick);
    window.addEventListener("popstate", onBack);
    wide.addEventListener("change", onBack);
    return () => {
      window.removeEventListener("scroll", onScroll);
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("click", onClick);
      window.removeEventListener("popstate", onBack);
      wide.removeEventListener("change", onBack);
    };
  }, []);

  const linkCls = "inline-flex h-11 items-center rounded-control px-3 text-[0.9688rem]";
  const here = "underline decoration-neige decoration-2 underline-offset-8";
  const link = (href: string) => ({ href, "aria-current": pathname === href ? ("page" as const) : undefined });

  return (
    <header
      data-solid={solid || undefined}
      className="site-header safe-x group/header fixed inset-x-0 top-0 z-50 text-neige transition-colors duration-300 has-[details[open]]:bg-laque data-solid:bg-laque forced-colors:bg-[Canvas]"
    >
      {/* Voile neutre : le menu reste lisible sur la neige, le ciel ou une façade rouge.
          L’accueil a le sien, sur sa photo. */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-32 bg-gradient-to-b from-laque/85 via-laque/65 via-45% to-transparent transition-opacity duration-300 group-has-[details[open]]/header:opacity-0 group-data-solid/header:opacity-0 ${
          pathname === "/" ? "opacity-0" : ""
        }`}
      />
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <LiveLogo progress className="h-[58px] w-auto" linkClassName="shrink-0" />

        <nav aria-label="Navigation principale" className="hidden items-center gap-1 lg:flex">
          <details
            ref={servicesRef}
            className="services-menu group relative"
            onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && closeServices()}
          >
            <summary
              aria-current={services.some((s) => s.href === pathname) || undefined}
              className={`${linkCls} cursor-pointer list-none gap-1.5 [&::-webkit-details-marker]:hidden`}
            >
              <span className="nav-label">Services</span>
              <ChevronDown aria-hidden size={16} strokeWidth={1.5} className="transition-[rotate,translate] duration-200 group-open:rotate-180 group-[:not([open])]:group-has-[summary:hover]:translate-y-0.5" />
            </summary>
            <ul onClick={closeServices} className="absolute left-0 top-[calc(100%+1.125rem)] w-[26rem] rounded-b-card border border-t-0 border-neige/10 bg-roche p-2">
              {services.map((s) => (
                <li key={s.href}>
                  <Link {...link(s.href)} className="group/service block rounded-control px-4 py-3 transition-colors duration-150 hover:bg-neige/8">
                    <span className="nav-label font-medium leading-snug">{s.label}</span>
                    <span className="mt-0.5 block text-[0.9375rem] leading-snug text-brume">{s.short}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </details>
          {mainNav.map((n) => (
            <Link key={n.href} {...link(n.href)} className={linkCls}>
              <span className="nav-label">{n.label}</span>
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <a href={telHref} className="nums hidden h-11 items-center gap-2 px-3 text-[0.9688rem] sm:inline-flex">
            <Phone aria-hidden size={16} strokeWidth={1.5} />
            <span className="nav-label"><span className="sr-only">Appeler le </span>{site.phone}</span>
          </a>
          <ButtonLink href="/reservation" variant="snow" className="max-sm:hidden">
            Réserver
          </ButtonLink>
          <button
            type="button"
            {...invoke("show-modal")}
            // Le navigateur qui connaît `command` ouvre le menu lui-même.
            onClick={() => !("command" in HTMLButtonElement.prototype) && !menuRef.current?.open && menuRef.current?.showModal()}
            aria-label="Ouvrir le menu"
            aria-haspopup="dialog"
            className="-mr-3 inline-flex size-12 items-center justify-center rounded-control lg:hidden"
          >
            <Menu aria-hidden size={24} strokeWidth={1.5} />
          </button>
        </div>
      </div>

      <dialog
        id="menu"
        ref={menuRef}
        aria-label="Menu"
        onClick={(e) => internal(e) && closeMenu()}
        className="site-menu safe-x m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-laque text-neige backdrop:bg-transparent"
      >
        <div className="flex min-h-full flex-col">
          <div className="sticky top-0 z-10 bg-laque">
            <div className="wrap flex h-20 items-center justify-between short:h-17">
              <Logo className="h-[58px] w-auto" />
              <button
                type="button"
                {...invoke("close")}
                onClick={() => menuRef.current?.open && !("command" in HTMLButtonElement.prototype) && closeMenu()}
                aria-label="Fermer le menu"
                className="-mr-3 inline-flex size-12 items-center justify-center rounded-control"
              >
                <X aria-hidden size={24} strokeWidth={1.5} />
              </button>
            </div>
          </div>
          <div className="wrap flex grow flex-col gap-y-8 short:gap-y-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 short:pt-0">
            <nav aria-label="Menu mobile" className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
              <ul className="border-t border-neige/12">
                {services.map((n) => (
                  <li key={n.href} className="border-b border-neige/12">
                    <Link {...link(n.href)} className={`display-md flex min-h-14 items-center py-2.5 short:min-h-12 short:py-1.5 ${pathname === n.href ? here : ""}`}>{n.label}</Link>
                  </li>
                ))}
              </ul>
              <ul className="grid grid-cols-2 content-start gap-x-6 sm:border-t sm:border-neige/12 sm:pt-1.5">
                {mainNav.map((n) => (
                  <li key={n.href}>
                    <Link {...link(n.href)} className={`flex min-h-12 items-center text-[1.125rem] ${pathname === n.href ? here : ""}`}>{n.label}</Link>
                  </li>
                ))}
                {social.map((n) => (
                  <li key={n.href}>
                    <a href={n.href} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center text-[1.125rem] text-brume">{n.label}</a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto grid gap-3 sm:mt-0 sm:grid-cols-2 sm:gap-x-10">
              <ButtonLink href={telHref} variant="ghost" className="nums">
                <Phone aria-hidden size={18} strokeWidth={1.5} /> <span className="sr-only">Appeler le </span>{site.phone}
              </ButtonLink>
              <ButtonLink href="/reservation" variant="snow">Réserver un trajet</ButtonLink>
            </div>
          </div>
        </div>
      </dialog>
    </header>
  );
}
