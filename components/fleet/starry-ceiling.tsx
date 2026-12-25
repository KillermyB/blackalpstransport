"use client";

import { useEffect, useRef, useState } from "react";
import { Photo } from "@/components/ui/photo";
import { LIGHT_UP, STAR_FADE, stars } from "./stars";
import "./starry-ceiling.css";

type Tint = "orange" | "bleu";
type Rgb = [number, number, number];

const tints: { id: Tint; label: string; core: Rgb; halo: Rgb }[] = [
  { id: "orange", label: "Orangé", core: [255, 206, 164], halo: [255, 84, 28] },
  { id: "bleu", label: "Bleu", core: [206, 212, 255], halo: [62, 76, 255] },
];

/** Le canevas couvre le haut de la photo, là où se trouve le plafond. */
const CEILING = 0.4;
const PHOTO_RATIO = 1448 / 1086;

/** Part du plafond qui change de couleur en même temps, quand la vague passe de l’arrière vers l’avant. */
const WAVE = 0.4;

/** `time` : avancée de l’allumage ; `level` : 1 allumé, 0 éteint ; `blue` : 0 orangé, 1 bleu, entre les deux la vague. */
type Light = { time: number; level: number; blue: number };

function draw(canvas: HTMLCanvasElement, light: Light) {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const { width } = canvas;
  const height = width * PHOTO_RATIO;
  const mix = (key: "core" | "halo", blue: number) =>
    `rgb(${tints[0][key].map((c, i) => Math.round(c + (tints[1][key][i] - c) * blue)).join(" ")})`;
  const layers = [
    { key: "halo", size: 3.4, alpha: 0.09 },
    { key: "halo", size: 2.4, alpha: 0.14 },
    { key: "halo", size: 1.6, alpha: 0.36 },
    { key: "core", size: 0.85, alpha: 1 },
  ] as const;
  const waving = light.blue > 0 && light.blue < 1;
  ctx.clearRect(0, 0, width, canvas.height);
  for (const layer of layers) {
    ctx.fillStyle = mix(layer.key, light.blue);
    for (const s of stars) {
      const on = Math.min(1, Math.max(0, (light.time - s.delay) / STAR_FADE)) * light.level;
      if (!on) continue;
      ctx.globalAlpha = on * layer.alpha * (0.35 + 0.65 * s.power);
      if (waving) {
        const rank = s.delay / (LIGHT_UP - STAR_FADE);
        ctx.fillStyle = mix(layer.key, Math.min(1, Math.max(0, (light.blue * (1 + WAVE) - rank) / WAVE)));
      }
      ctx.beginPath();
      ctx.arc(s.x * width, s.y * height, width * (0.0007 + 0.0021 * s.power) * layer.size, 0, 7);
      ctx.fill();
    }
  }
}

/** La photo de la Classe V avec son interrupteur : les points du plafond s'allument un à un. */
export function StarryCeiling({ className = "" }: { className?: string }) {
  const [on, setOn] = useState(false);
  const [tint, setTint] = useState<Tint>("orange");
  const root = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const light = useRef<Light>({ time: 0, level: 0, blue: 0 });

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
    const goal = { level: on ? 1 : 0, blue: tint === "bleu" ? 1 : 0 };
    if (on && !l.level) Object.assign(l, { time: 0, blue: goal.blue });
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
      l.blue = towards(l.blue, goal.blue, dt / 900);
      if (on) l.time = Math.min(LIGHT_UP, l.time + dt);
      draw(el, l);
      if (l.level !== goal.level || l.blue !== goal.blue || (on && l.time < LIGHT_UP)) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [on, tint]);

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
    setOn(next);
    // Interrupteur atteint alors que le plafond est déjà passé sous l'en-tête : on y revient.
    const top = canvas.current?.getBoundingClientRect().top ?? 0;
    if (next && !on && top < 0) root.current?.scrollIntoView({ block: "start" });
  };

  return (
    <div ref={root} id="plafond" className={`sky ${className}`} data-on={on || undefined} data-tint={tint}>
      <div className="sky-frame">
        <div className="sky-photo">
          <Photo name="v-ciel-etoile" focus="50% 0%" quality={82} sizes="(max-width: 1023px) 100vw, 62vw" className="h-full w-full" />
          <span aria-hidden className="sky-off" />
          <span aria-hidden className="sky-dusk" />
          <canvas ref={canvas} aria-hidden className="sky-stars" />
        </div>
      </div>
      <div className="sky-bar">
        <button type="button" role="switch" aria-checked={on} onClick={() => turn(!on)} className="sky-switch">
          <span aria-hidden className="sky-track"><span className="sky-thumb" /></span>
          <span>Allumer le <span className="whitespace-nowrap">plafond étoilé</span></span>
        </button>
        <fieldset className="sky-tints">
          <legend className="sr-only">Couleur du plafond étoilé</legend>
          {tints.map((t) => (
            <label key={t.id} className="sky-tint">
              <input
                type="radio"
                name="plafond"
                autoComplete="off"
                value={t.id}
                checked={tint === t.id}
                onChange={() => setTint(t.id)}
                onClick={() => turn(true)}
                className="sr-only"
              />
              <span aria-hidden className="sky-dot" style={{ background: `rgb(${(t.id === "bleu" ? [122, 134, 255] : [255, 140, 82]).join(" ")})` }} />
              <span className="max-sm:sr-only">{t.label}</span>
            </label>
          ))}
        </fieldset>
      </div>
    </div>
  );
}
