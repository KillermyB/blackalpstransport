"use client";

import { useEffect, useRef } from "react";
import { facetPaths } from "@/components/ui/logo";
import "./versant.css";

/** L'angle où les lames se posent, et ce que la souris y ajoute d'un bord à l'autre. */
const REST = 0.2;
const SWAY = 0.5;
/** Angle d'arrivée, quand le haut du volume entre à l'écran. */
const ARRIVAL = -0.95;
const RISE = 0.07;
/** Ressort : raideur, frein. */
const SPRING = { k: 46, c: 11 };
const FULL = Math.PI * 2;

/**
 * Le logo en acier, en volume et en temps réel. Il pivote pendant qu'on arrive en bas de page, suit la souris,
 * et se fait tourner en le tirant. Le dessin à plat est là d'abord ; il reste sans WebGL ou sans JavaScript.
 * Le calcul s'arrête dès que rien ne bouge.
 */
export function Versant({ className = "" }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const host = box.current!;
    const calm = matchMedia("(prefers-reduced-motion: reduce)");
    const area = host.closest("footer") ?? host;
    let stop: (() => void) | undefined;
    let gone = false;

    const start = async () => {
      const { createScene } = await import("./scene");
      if (gone) return;
      const canvas = document.createElement("canvas");
      const scene = createScene(canvas);
      if (!scene) return;
      host.append(canvas);

      const s = { turn: calm.matches ? REST : ARRIVAL, speed: 0, mouse: 0, spin: 0, arrival: 0, frame: 0, last: 0, near: false, drag: null as null | { x: number; at: number; v: number } };
      const target = () => (calm.matches ? REST : ARRIVAL + (REST - ARRIVAL) * s.arrival + s.mouse * SWAY * s.arrival) + s.spin;
      const paint = () => scene.draw({ turn: s.turn, rise: RISE + 0.05 * (1 - s.arrival), light: s.mouse * 0.12 });
      const step = (now: number) => {
        s.frame = 0;
        const dt = s.last ? Math.min(0.032, Math.max(0, now - s.last) / 1000) : 0.016;
        s.last = now;
        const to = target();
        if (s.drag) {
          s.speed = (to - s.turn) / Math.max(dt, 0.008);
          s.turn = to;
        } else {
          for (let i = 0; i < 2; i++) {
            s.speed += (SPRING.k * (to - s.turn) - SPRING.c * s.speed) * (dt / 2);
            s.turn += s.speed * (dt / 2);
          }
        }
        const still = Math.abs(to - s.turn) < 0.0006 && Math.abs(s.speed) < 0.002;
        if (still && !s.drag) {
          // Les tours complets s'oublient, l'angle reste le même.
          const laps = Math.round(s.spin / FULL) * FULL;
          s.spin -= laps;
          s.turn = to - laps;
          s.speed = 0;
        }
        paint();
        if (!still) ask();
        else s.last = 0;
      };
      const ask = () => { if (s.near && !document.hidden) s.frame ||= requestAnimationFrame(step); };

      /** De 0, quand le haut du volume entre à l'écran, à 1, au bout de la page. */
      const scroll = () => {
        const top = host.getBoundingClientRect().top;
        const left = document.documentElement.scrollHeight - innerHeight - scrollY;
        const run = innerHeight - top;
        s.arrival = Math.min(1, Math.max(0, run / Math.max(1, run + Math.max(0, left - 8))));
        ask();
      };
      const resize = new ResizeObserver(([entry]) => {
        // Un peu plus fin que l'écran : les arêtes restent nettes en tournant.
        const ratio = Math.min(devicePixelRatio * 1.5, 3);
        canvas.width = Math.round(entry.contentRect.width * ratio);
        canvas.height = Math.round(entry.contentRect.height * ratio);
        // Changer la taille efface l'image : elle est redessinée avant l'affichage.
        paint();
      });
      const seen = new IntersectionObserver(([entry]) => {
        s.near = entry.isIntersecting;
        s.last = 0;
        scroll();
      }, { rootMargin: "80px 0px" });

      const move = (e: PointerEvent) => {
        if (calm.matches) return;
        if (s.drag) {
          const x = (e.clientX - s.drag.x) / host.clientHeight;
          s.drag.v = s.drag.v * 0.6 + (x - s.drag.at) * 0.4;
          s.drag.at = x;
          s.spin = x * 2.6;
        } else if (e.pointerType === "mouse") s.mouse = (e.clientX / innerWidth - 0.5) * 2;
        ask();
      };
      const leave = () => {
        s.mouse = 0;
        ask();
      };
      const down = (e: PointerEvent) => {
        if (calm.matches || e.button) return;
        canvas.setPointerCapture(e.pointerId);
        s.drag = { x: e.clientX, at: 0, v: 0 };
      };
      // Lâché, le volume finit son tour ou revient : il se repose toujours de face.
      const up = () => {
        if (!s.drag) return;
        const thrown = s.spin + s.drag.v * 26;
        s.drag = null;
        s.spin = Math.round(thrown / FULL) * FULL;
        ask();
      };
      const lost = (e: Event) => {
        e.preventDefault();
        stop?.();
      };

      resize.observe(host);
      seen.observe(host);
      host.dataset.ready = "";
      addEventListener("scroll", scroll, { passive: true });
      document.addEventListener("visibilitychange", ask);
      area.addEventListener("pointermove", move as EventListener);
      area.addEventListener("pointerleave", leave);
      canvas.addEventListener("pointerdown", down);
      canvas.addEventListener("pointerup", up);
      canvas.addEventListener("pointercancel", up);
      canvas.addEventListener("webglcontextlost", lost);
      stop = () => {
        stop = undefined;
        cancelAnimationFrame(s.frame);
        s.near = false;
        resize.disconnect();
        seen.disconnect();
        removeEventListener("scroll", scroll);
        document.removeEventListener("visibilitychange", ask);
        area.removeEventListener("pointermove", move as EventListener);
        area.removeEventListener("pointerleave", leave);
        canvas.removeEventListener("webglcontextlost", lost);
        delete host.dataset.ready;
        canvas.remove();
        scene.dispose();
      };
    };

    // Rien n'est chargé tant que le bas de la page est loin.
    const approach = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      approach.disconnect();
      void start();
    }, { rootMargin: "700px 0px" });
    approach.observe(host);
    return () => {
      gone = true;
      approach.disconnect();
      stop?.();
    };
  }, []);

  return (
    <div ref={box} aria-hidden className={`versant ${className}`}>
      {/* Même cadrage que le rendu (FRAME dans scene.ts) : l'un remplace l'autre sans sauter. */}
      <svg viewBox="-212 -381.6 424 489.6">
        {Object.entries(facetPaths).map(([face, d]) => <path key={face} d={d} className={`versant-${face}`} />)}
      </svg>
    </div>
  );
}
