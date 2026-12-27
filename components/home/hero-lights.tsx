"use client";

import { useEffect, useLayoutEffect, useRef } from "react";
import { sunAt } from "@/lib/sky";
import { NIGHT, nightScript } from "./hero-night";

/** Nuit ou jour, avant la première image. En navigation interne le script ne s'exécute pas : l'effet s'en charge. */
export function HeroNight() {
  const ref = useRef<HTMLScriptElement>(null);
  useLayoutEffect(() => {
    const update = () => ref.current?.parentElement?.toggleAttribute("data-nuit", sunAt(Date.now()).altitude < NIGHT);
    update();
    document.addEventListener("visibilitychange", update);
    return () => document.removeEventListener("visibilitychange", update);
  }, []);
  return (
    <script
      ref={ref}
      type={typeof window === "undefined" ? "text/javascript" : "text/plain"}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: nightScript }}
    />
  );
}

/**
 * Les phares, allumés la nuit. La voiture répond par un appel de phares quand on la touche,
 * quand on s'approche du bouton « Réserver », et une fois à l'arrivée sur le site.
 * Pur décor : rien à annoncer, rien à atteindre au clavier.
 */
export function HeroLights() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    const car = root?.querySelector(".une-car");
    const cta = root?.parentElement?.querySelector(".une-action a");
    if (!root || !car || !cta) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
    const lamps = [...root.querySelectorAll<HTMLElement>(".une-light")];
    let running: Animation | undefined;

    const flash = () => {
      if (running?.playState === "running") return;
      // De jour, deux éclats ; la nuit, les phares sont déjà pleins, ils s'éteignent deux fois. Jamais plus.
      const [rest, call] = root.parentElement?.hasAttribute("data-nuit") ? [1, 0.2] : [0, 1];
      for (const lamp of lamps) {
        // Sans animation, un seul changement qui reste un instant.
        running = lamp.animate(
          calm.matches
            ? { opacity: [rest, call, call, rest], offset: [0, 0.2, 0.8, 1] }
            : { opacity: [rest, call, call, rest, rest, call, call, rest], offset: [0, 0.07, 0.2, 0.36, 0.44, 0.51, 0.66, 1] },
          { duration: 1100, easing: "ease-out" },
        );
      }
    };
    const over = (e: Event) => (e as PointerEvent).pointerType === "mouse" && flash();
    const focus = () => cta.matches(":focus-visible") && flash();

    car.addEventListener("pointerenter", over);
    car.addEventListener("click", flash);
    cta.addEventListener("pointerenter", over);
    cta.addEventListener("focus", focus);
    // Première visite, de jour : elle salue une fois le titre en place. La nuit, ses phares s'allument.
    const first = document.documentElement.classList.contains("intro") && !root.parentElement?.hasAttribute("data-nuit");
    const hello = first ? setTimeout(flash, 2300) : undefined;
    return () => {
      clearTimeout(hello);
      car.removeEventListener("pointerenter", over);
      car.removeEventListener("click", flash);
      cta.removeEventListener("pointerenter", over);
      cta.removeEventListener("focus", focus);
    };
  }, []);

  return (
    <div ref={ref} className="une-plate une-lights" aria-hidden="true">
      <span className="une-car" />
      <span className="une-light une-light-1" />
      <span className="une-light une-light-2" />
    </div>
  );
}
