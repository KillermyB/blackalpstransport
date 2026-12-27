"use client";

import { ChevronDown, Menu, Phone, X } from "lucide-react";
import Link from "@/components/ui/link";
import { useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent, type MouseEvent, type PointerEvent } from "react";
import { ButtonLink } from "@/components/ui/button";
import { LiveLogo } from "@/components/ui/live-logo";
import { Logo } from "@/components/ui/logo";
import { mainNavIn, phoneIn, servicesIn, site, telHref } from "@/lib/site";
import { bookingHref } from "./booking-href";
import { useLang, useRoute } from "./lang";
import { LangLink } from "./lang-link";

const social = [
  { href: site.instagram, label: "Instagram" },
  { href: site.facebook, label: "Facebook" },
];

/** Ouvre et ferme le menu sans JavaScript, là où le navigateur connaît ces attributs. */
const invoke = (command: "show-modal" | "close") => ({ command, commandfor: "menu" });

export function Header() {
  const pathname = useRoute();
  const { lang, t } = useLang();
  const [services, mainNav] = [servicesIn(lang), mainNavIn(lang)];
  const [solid, setSolid] = useState(false);
  const servicesRef = useRef<HTMLDetailsElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const hover = useRef({ timer: 0, openedAt: -Infinity, scrollY: 0 });
  const reservedAt = useRef(-Infinity);

  const closeServices = () => servicesRef.current?.removeAttribute("open");
  const closeMenu = () => menuRef.current?.close();
  /** Un lien vers la page déjà ouverte n'amène pas de nouvelle page : le menu se ferme tout de suite. */
  const onMenuClick = (e: MouseEvent) => {
    if ((e.target as Element).closest("a")?.pathname === location.pathname) closeMenu();
  };
  /** À la souris, le menu s'ouvre après un court arrêt et pardonne une sortie de travers. */
  const hoverServices = (e: PointerEvent, open: boolean) => {
    if (e.pointerType !== "mouse") return;
    window.clearTimeout(hover.current.timer);
    hover.current.timer = window.setTimeout(() => {
      if (!open) return closeServices();
      if (servicesRef.current && !servicesRef.current.open) {
        servicesRef.current.open = true;
        hover.current.openedAt = performance.now();
      }
    }, open ? 90 : 220);
  };
  /** Flèches haut et bas : du mot « Services » au premier lien, puis d'un lien à l'autre. */
  const walkServices = (e: KeyboardEvent<HTMLDetailsElement>) => {
    const step = e.key === "ArrowDown" ? 1 : e.key === "ArrowUp" && e.currentTarget.open ? -1 : 0;
    if (!step) return;
    e.preventDefault();
    e.currentTarget.open = true;
    const stops = [...e.currentTarget.querySelectorAll<HTMLElement>("summary, a")];
    stops[stops.indexOf(e.target as HTMLElement) + step]?.focus({ preventScroll: true });
  };

  // Le menu du téléphone reste devant jusqu'à l'arrivée de la page choisie : l'ancienne ne reparaît pas entre les deux.
  useLayoutEffect(() => closeMenu, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setSolid(window.scrollY > 24);
      // La liste ne suit pas la lecture : au-delà d'un petit défilement, elle se referme.
      if (!servicesRef.current?.open || Math.abs(window.scrollY - hover.current.scrollY) < 80) return;
      if (servicesRef.current.contains(document.activeElement)) servicesRef.current.querySelector("summary")?.focus({ preventScroll: true });
      closeServices();
    };
    onScroll();
    const onDown = (e: globalThis.PointerEvent) => {
      if (!servicesRef.current?.contains(e.target as Node)) closeServices();
    };
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key !== "Escape" || !servicesRef.current?.open) return;
      closeServices();
      servicesRef.current.querySelector("summary")?.focus();
    };
    const root = document.documentElement;
    const settle = () => root.style.removeProperty("scroll-behavior");
    // Un lien vers la page déjà ouverte (logo, menus, pied de page) remonte en haut, ce que Next ne fait pas.
    const onClick = (e: globalThis.MouseEvent) => {
      settle();
      const a = e.target instanceof Element && e.target.closest<HTMLAnchorElement>("a[href]");
      if (!a || a.target || e.ctrlKey || e.metaKey || e.shiftKey || a.origin !== location.origin || a.pathname !== location.pathname) return;
      // La page ouverte peut avoir gardé un choix dans son adresse (/flotte?personnes=9) : c'est la même page.
      if (a.search && a.search !== location.search) return;
      // Le défilement doux est réservé à ces deux cas. En CSS sur toute la page, il se rejouait à chaque retour arrière.
      const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (!a.hash) window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "instant" });
      else if (smooth && !a.classList.contains("skip-link")) {
        root.style.scrollBehavior = "smooth";
        // `scrollend` manque à Safari avant iOS 26.2, et n'arrive nulle part si l'ancre était déjà en place.
        window.addEventListener("scrollend", settle, { once: true });
        window.setTimeout(settle, 1200);
      }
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
  const booking = pathname === "/reservation";
  const link = (href: string) => ({ href, "aria-current": pathname === href ? ("page" as const) : undefined });

  return (
    <header
      data-solid={solid || undefined}
      className="site-header safe-x group/header fixed inset-x-0 top-0 z-50 text-neige transition-colors delay-150 duration-200 has-[details[open]]:bg-laque has-[details[open]]:delay-0 data-solid:bg-laque data-solid:delay-0 forced-colors:bg-[Canvas]"
    >
      {/* Voile neutre : le menu reste lisible sur la neige, le ciel ou une façade rouge.
          L’accueil a le sien, sur sa photo ; la page handicap a déjà du noir sous le menu. */}
      <span
        aria-hidden
        className={`pointer-events-none absolute inset-x-0 top-0 -z-10 h-28 bg-gradient-to-b from-laque/85 via-laque/65 via-45% to-transparent transition-opacity duration-200 group-has-[details[open]]/header:opacity-0 group-has-[details[open]]/header:delay-200 group-data-solid/header:opacity-0 group-data-solid/header:delay-200 ${
          ["/", "/transport-handicap-et-seniors"].includes(pathname) ? "opacity-0" : ""
        }`}
      />
      <div className="wrap flex h-20 items-center justify-between gap-6">
        <LiveLogo progress className="h-[58px] w-auto" linkClassName="header-logo shrink-0" />

        <nav aria-label={t("Navigation principale", "Main navigation")} className="hidden items-center gap-1 lg:flex">
          <details
            ref={servicesRef}
            className="services-menu group relative"
            onPointerEnter={(e) => hoverServices(e, true)}
            onPointerLeave={(e) => hoverServices(e, false)}
            onToggle={() => { hover.current.scrollY = window.scrollY; }}
            onKeyDown={walkServices}
            onBlur={(e) => e.relatedTarget && !e.currentTarget.contains(e.relatedTarget) && closeServices()}
          >
            <summary
              aria-current={services.some((s) => s.href === pathname) || undefined}
              // Le clic qui suit de près l'ouverture au survol ne referme pas le menu.
              onClick={(e) => performance.now() - hover.current.openedAt < 500 && e.preventDefault()}
              className={`${linkCls} cursor-pointer list-none gap-1.5 [&::-webkit-details-marker]:hidden`}
            >
              <span className="nav-label">Services</span>
              <ChevronDown aria-hidden size={16} strokeWidth={1.5} className="transition-[rotate,translate] duration-[260ms] ease-route group-open:rotate-180 group-[:not([open])]:group-has-[summary:hover]:translate-y-0.5" />
            </summary>
            <ul onClick={closeServices} className="absolute left-0 top-[calc(100%+1.125rem)] w-[26rem] rounded-b-card border border-t-0 border-neige/10 bg-roche p-2 before:absolute before:inset-x-0 before:-top-[1.125rem] before:h-[1.125rem]">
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
          <LangLink className={`${linkCls} min-w-11 justify-center`} />
          <a
            href={telHref}
            // Un double clic sur « Réserver » tomberait sur le téléphone, qui vient de prendre sa place.
            onClick={(e) => performance.now() - reservedAt.current < 800 && e.preventDefault()}
            className={`nums hidden h-11 items-center gap-2 px-3 text-[0.9688rem] sm:inline-flex ${booking ? "lg:translate-x-3" : ""}`}
          >
            <Phone aria-hidden size={16} strokeWidth={1.5} />
            <span className="nav-label"><span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}</span>
          </a>
          {/* Sur la réservation, il ramènerait au début. Sa place reste prise, à gauche du téléphone, pour que le menu ne bouge pas. */}
          <ButtonLink
            href={bookingHref(pathname)}
            variant="snow"
            onClick={() => { reservedAt.current = performance.now(); }}
            className={`max-sm:hidden ${booking ? "invisible order-first" : ""}`}
          >
            {t("Réserver", "Book")}
          </ButtonLink>
          <button
            type="button"
            {...invoke("show-modal")}
            // Le navigateur qui connaît `command` ouvre le menu lui-même.
            onClick={() => !("command" in HTMLButtonElement.prototype) && !menuRef.current?.open && menuRef.current?.showModal()}
            aria-label={t("Ouvrir le menu", "Open the menu")}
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
        onClick={onMenuClick}
        className="site-menu group/menu safe-x m-0 h-dvh max-h-none w-full max-w-none overscroll-contain bg-laque text-neige backdrop:bg-transparent"
      >
        <div className="flex min-h-full flex-col">
          <div className="sticky top-0 z-10 bg-laque">
            <div className="wrap flex h-20 items-center justify-between short:h-17">
              <Link href="/" aria-label={t("Black Alps Transport, accueil", "Black Alps Transport, home")} className="tap">
                <Logo className="h-[58px] w-auto" />
              </Link>
              <button
                type="button"
                {...invoke("close")}
                onClick={() => menuRef.current?.open && !("command" in HTMLButtonElement.prototype) && closeMenu()}
                aria-label={t("Fermer le menu", "Close the menu")}
                className="-mr-3 inline-flex size-12 items-center justify-center rounded-control"
              >
                <X aria-hidden size={24} strokeWidth={1.5} />
              </button>
            </div>
          </div>
          <div className="wrap flex grow flex-col gap-y-8 short:gap-y-4 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 short:pt-0">
            <nav aria-label={t("Menu mobile", "Mobile menu")} className="grid gap-x-10 gap-y-5 sm:grid-cols-2">
              <ul className="border-t border-neige/12">
                {services.map((n) => (
                  <li key={n.href} className="border-b border-neige/12">
                    <Link {...link(n.href)} className={`display-md flex min-h-14 items-center py-2.5 short:min-h-12 short:py-1.5`}><span className="nav-label">{n.label}</span></Link>
                  </li>
                ))}
              </ul>
              <ul className="grid grid-cols-2 content-start gap-x-6 sm:border-t sm:border-neige/12 sm:pt-1.5">
                {mainNav.map((n) => (
                  <li key={n.href}>
                    <Link {...link(n.href)} className="flex min-h-12 items-center text-[1.125rem]"><span className="nav-label">{n.label}</span></Link>
                  </li>
                ))}
                {social.map((n) => (
                  <li key={n.href}>
                    <a href={n.href} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center text-[1.125rem] text-brume"><span className="nav-label">{n.label}</span></a>
                  </li>
                ))}
              </ul>
            </nav>
            <div className="mt-auto grid gap-3 sm:mt-0 sm:grid-cols-2 sm:gap-x-10">
              <ButtonLink href={telHref} variant="ghost" className="nums">
                <Phone aria-hidden size={18} strokeWidth={1.5} /> <span className="sr-only">{t("Appeler le", "Call")} </span>{phoneIn(lang)}
              </ButtonLink>
              {/* Absent du menu ouvert sur la réservation, mais pas retiré sous les yeux quand il vient d'y mener. */}
              <ButtonLink href={bookingHref(pathname)} variant="snow" className={booking ? "group-open/menu:hidden" : ""}>{t("Réserver un trajet", "Book a ride")}</ButtonLink>
            </div>
          </div>
        </div>
      </dialog>
    </header>
  );
}
