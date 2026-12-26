"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { usePathname } from "next/navigation";

const pending = () => document.querySelectorAll('[data-reveal]:not([data-reveal="in"])');
const show = (el: Element) => el.setAttribute("data-reveal", "in");

/** Un seul observateur pour tous les éléments [data-reveal] de la page. */
export function RevealObserver() {
  const pathname = usePathname();
  const back = useRef(false);

  useEffect(() => {
    const onBack = () => {
      back.current = true;
    };
    window.addEventListener("popstate", onBack);
    return () => window.removeEventListener("popstate", onBack);
  }, []);

  // Retour arrière : la page a déjà été lue. Tout est posé avant la première image, sans réapparition.
  useLayoutEffect(() => {
    if (back.current) pending().forEach(show);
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
