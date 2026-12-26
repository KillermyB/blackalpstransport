"use client";

import type { ReactNode } from "react";
import { ButtonLink } from "@/components/ui/button";

/**
 * De l'ouverture à la phrase à trous. La page glisse et le curseur attend déjà dans le premier trou ;
 * au doigt, le titre seulement, pour ne pas ouvrir le clavier.
 */
export function ToMessage({ children }: { children: ReactNode }) {
  return (
    <ButtonLink
      href="#lm-message"
      variant="ghost"
      onClick={(e) => {
        const title = document.getElementById("lm-message");
        if (!title) return;
        e.preventDefault();
        const mouse = matchMedia("(pointer: fine)").matches;
        (mouse ? document.getElementById("lm-route") : title)?.focus({ preventScroll: true });
        title.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      }}
    >
      {children}
    </ButtonLink>
  );
}
