"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const pending = () => document.querySelectorAll('[data-reveal]:not([data-reveal="in"])');
const show = (el: Element) => el.setAttribute("data-reveal", "in");

/** Ce qui se passe quand une page arrive : un fondu court, le focus en haut, puis les éléments [data-reveal] au fil du défilement. */
export function PageArrival() {
  const pathname = usePathname();
  const from = useRef(pathname);
  const back = useRef(false);

  useEffect(() => {
    const onBack = () => {
      // Une ancre ou une étape de la réservation change l'adresse, pas la page.
      back.current = location.pathname !== from.current;
      // La page retrouve sa place d'un coup, même si une ancre glissait encore (header.tsx).
      if (back.current) document.documentElement.style.removeProperty("scroll-behavior");
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  useLayoutEffect(() => {
    if (from.current === pathname) return;
    from.current = pathname;
    const main = document.getElementById("contenu");
    if (back.current) {
      // Retour arrière : la page a déjà été lue. Tout est posé avant la première image, sans réapparition.
      pending().forEach(show);
      main?.getAnimations({ subtree: true }).forEach((a) => a instanceof CSSTransition && a.finish());
    } else if (!location.hash) {
      // Le lien suivi a disparu, ou il est resté tout en bas : au clavier, on repart du haut de la page.
      if (document.activeElement?.matches("body, .site-footer *, .services-menu:not([open]) a")) main?.focus({ preventScroll: true });
      // Le haut de chaque page est noir : la lumière y monte, le blanc des sections suivantes ne bouge pas. Pas de View Transition, qui perdrait tout clic fait pendant le fondu.
      if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
        main?.querySelector("section, form")?.animate({ filter: ["brightness(0)", "brightness(1)"] }, { duration: 260, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
      }
    }
    back.current = false;
  }, [pathname]);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      pending().forEach(show);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            show(entry.target);
            io.unobserve(entry.target);
          }
        }
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.05 },
    );
    pending().forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [pathname]);
  return null;
}
