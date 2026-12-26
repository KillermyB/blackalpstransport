"use client";

import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/ui/photo";
import { LIGHT_UP, STAR_FADE, stars } from "./stars";
import "./starry-ceiling.css";

/** Les points du plafond : un cœur blanc, un léger voile gris autour. */
const COLORS = { core: "#fff", halo: "#c8c8c8" };

/** Le canevas couvre le haut de la photo, là où se trouve le plafond. */
const CEILING = 0.4;
const PHOTO_RATIO = 1448 / 1086;

/** `time` : avancée de l’allumage ; `level` : 1 allumé, 0 éteint ; `hint` : quelques points du fond répondent à la souris. */
type Light = { time: number; level: number; hint: number };
/** Les points qui répondent en premier, et leur éclat. */
const HINT = { until: 500, power: 0.65 };

function draw(canvas: HTMLCanvasElement, light: Light) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width } = canvas;
  const height = width * PHOTO_RATIO;
  // Sur une photo très large, les points grandissent moins vite qu'elle : ils restent des points.
  const dot = width * Math.min(1, (800 / (canvas.clientWidth || 800)) ** 0.6);
  const layers = [
    { key: "halo", size: 3.4, alpha: 0.09 },
    { key: "halo", size: 2.4, alpha: 0.14 },
    { key: "halo", size: 1.6, alpha: 0.36 },
    { key: "core", size: 0.85, alpha: 1 },
  ] as const;
  ctx.clearRect(0, 0, width, canvas.height);
  for (const layer of layers) {
    ctx.fillStyle = COLORS[layer.key];
    for (const s of stars) {
      const lit = Math.min(1, Math.max(0, (light.time - s.delay) / STAR_FADE)) * light.level;
      const on = Math.max(lit, s.delay < HINT.until ? light.hint * HINT.power : 0);
      if (!on) continue;
      ctx.globalAlpha = on * layer.alpha * (0.35 + 0.65 * s.power);
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, dot * (0.0007 + 0.0021 * s.power) * layer.size, 0, 7);
      ctx.fill();
    }
  }
}

type Props = {
  className?: string;
  /** Le plafond s'allume seul, une fois, quand il arrive à l'écran ; l'interrupteur l'éteint. */
  auto?: boolean;
  sizes?: string;
};

/**
 * La photo de la Classe V avec son interrupteur : les points du plafond s'allument un à un.
 * Le cadre (.sky-frame) et la barre (.sky-bar) sont frères : l'accueil les place librement dans sa grille.
 */
export function StarryCeiling({ className = "", auto = false, sizes = "(max-width: 1023px) 100vw, 62vw" }: Props) {
  const [on, setOn] = useState(false);
  const [near, setNear] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<Light>({ time: 0, level: 0, hint: 0 });
  /** Vrai dès que le visiteur s'est servi de l'interrupteur : plus rien ne s'allume tout seul. */
  const touched = useRef(false);

  useEffect(() => {
    const el = canvas.current;
    if (!el) return;
    const fit = () => {
      const width = Math.round(el.clientWidth * Math.min(devicePixelRatio, 2));
      if (!width || width === el.width) return;
      el.width = width;
      el.height = Math.round(width * PHOTO_RATIO * CEILING);
      draw(el, light.current);
    };
    fit();
    const watch = new ResizeObserver(fit);
    watch.observe(el);
    return () => watch.disconnect();
  }, []);

  useEffect(() => {
    const el = canvas.current;
    const l = light.current;
    if (!el) return;
    const goal = { level: on ? 1 : 0, hint: near && !on ? 1 : 0 };
    if (on && !l.level) l.time = 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      Object.assign(l, goal, { time: LIGHT_UP });
      draw(el, l);
      return;
    }
    const towards = (from: number, to: number, step: number) =>
      from < to ? Math.min(to, from + step) : Math.max(to, from - step);
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = last ? Math.min(now - last, 50) : 16;
      last = now;
      // À l'allumage chaque point a sa propre montée ; un rallumage en cours d'extinction reprend où il en est.
      l.level = l.time ? towards(l.level, goal.level, dt / 350) : goal.level;
      l.hint = towards(l.hint, goal.hint, dt / 420);
      if (on) l.time = Math.min(LIGHT_UP, l.time + dt);
      draw(el, l);
      if (l.level !== goal.level || l.hint !== goal.hint || (on && l.time < LIGHT_UP)) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, near]);

  useEffect(() => {
    const el = canvas.current;
    if (!auto || !el || !("IntersectionObserver" in window)) return;
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting || entry.intersectionRatio < 0.5) return;
      io.disconnect();
      if (!touched.current) setOn(true);
    }, { threshold: 0.5 });
    io.observe(el);
    return () => io.disconnect();
  }, [auto]);

  // « /flotte#plafond » : le lien qui propose d'allumer le plafond l'allume vraiment, une fois arrivé dessus.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    const follow = () => {
      clearTimeout(timer);
      if (location.hash === "#plafond") timer = setTimeout(() => setOn(true), 900);
    };
    follow();
    window.addEventListener("hashchange", follow);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", follow);
    };
  }, []);

  const turn = (next: boolean) => {
    touched.current = true;
    setOn(next);
    // Interrupteur atteint alors que plus de la moitié du plafond est passée sous l'en-tête : on y revient.
    const sky = canvas.current?.getBoundingClientRect();
    if (!next || !sky || sky.bottom - 80 > sky.height / 2) return;
    const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
    canvas.current?.closest(".sky-frame")?.scrollIntoView({ block: "start", behavior: calm ? "auto" : "smooth" });
  };

  return (
    <div id="plafond" className={`sky ${className}`} data-on={on || undefined}>
      <div className="sky-frame">
        <div className="sky-photo">
          <Photo name="v-ciel-etoile" focus="50% 0%" quality={82} imgClassName="grayscale" sizes={sizes} className="h-full w-full" />
          <span aria-hidden className="sky-off" />
          <span aria-hidden className="sky-dusk" />
          <canvas ref={canvas} aria-hidden className="sky-stars" />
        </div>
      </div>
      <div className="sky-bar">
        <button
          type="button" role="switch" aria-checked={on} onClick={() => turn(!on)} className="sky-switch"
          onPointerEnter={(e) => e.pointerType === "mouse" && setNear(true)} onPointerLeave={() => setNear(false)}
        >
          <span aria-hidden className="sky-track"><span className="sky-thumb" /></span>
          <span className="whitespace-nowrap">Plafond étoilé</span>
        </button>
      </div>
    </div>
  );
}
