"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";

/** Un seul observateur pour tous les éléments [data-reveal] de la page. */
export function RevealObserver() {
  const pathname = usePathname();
  useEffect(() => {
    const show = (el: Element) => el.setAttribute("data-reveal", "in");
    const pending = () => document.querySelectorAll('[data-reveal]:not([data-reveal="in"])');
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
