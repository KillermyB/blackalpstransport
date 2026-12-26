"use client";

import { ButtonLink } from "@/components/ui/button";

/** Un vrai lien d'ancre : la page glisse jusqu'à l'horaire, puis reprend ses sauts immédiats (retour arrière). */
export function ComposeLink() {
  const glide = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    root.style.scrollBehavior = "smooth";
    setTimeout(() => root.style.removeProperty("scroll-behavior"), 1200);
  };
  return <ButtonLink href="#horaire" variant="ghost" onClick={glide}>Composer l’horaire</ButtonLink>;
}
