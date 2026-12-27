"use client";

import Link from "@/components/ui/link";
import { useEffect, useRef, type PointerEvent } from "react";
import { useLang } from "@/components/site/lang";
import { litPath, pointsOf, raise, toPath, yAt } from "./logo-motion";
import { logoPaths } from "./logo";

/** Raideur et frein des ressorts : le point suit le curseur, la crête suit le point. */
const FOLLOW = { k: 130, c: 21 };
const RAISE = { k: 170, c: 17 };

/**
 * Le logo qui mène à l'accueil. Au survol, un point parcourt la crête jusqu'au curseur, comme
 * la voiture sur le profil des trajets : la route faite s'épaissit et le sommet voisin se lève.
 * Au clavier et au doigt, le point fait le tour complet. Sans mouvement : la crête s'éclaire.
 *
 * `progress` : la crête s'éclaire aussi au fil de la page, en CSS seul (.logo-route dans globals.css).
 * Au survol, le point part alors de là où on en est dans la page, et y revient.
 * `wordmark` : la crête et « Black Alps » seuls, recadrés au plus juste pour le pied de page. La crête
 * s'y trace avec les derniers pixels de la page (.footer-ridge dans globals.css).
 */
export function LiveLogo({ size = "small", progress = false, wordmark = false, className = "", linkClassName = "" }: { size?: keyof typeof logoPaths; progress?: boolean; wordmark?: boolean; className?: string; linkClassName?: string }) {
  const { t } = useLang();
  const p = logoPaths[size];
  const [left, top, width] = p.viewBox.split(" ").map(Number);
  const viewBox = wordmark ? `${left} ${top} ${width} ${200 - top}` : p.viewBox;
  const svg = useRef<SVGSVGElement>(null);
  const ridge = useRef<SVGPathElement>(null);
  const lit = useRef<SVGPathElement>(null);
  const light = useRef<SVGGElement>(null);
  const dot = useRef<SVGCircleElement>(null);
  const motion = useRef({ frame: 0, last: 0, x: 0, vx: 0, a: 0, va: 0, targetX: 0, targetA: 0, on: false, lastLap: false });

  useEffect(() => {
    const m = motion.current;
    return () => {
      cancelAnimationFrame(m.frame);
      m.frame = 0;
    };
  }, []);

  const points = pointsOf(p.ridge);
  const end = points[points.length - 1].x;

  const draw = () => {
    const m = motion.current;
    const raised = raise(points, m.x, m.a);
    ridge.current?.setAttribute("d", toPath(raised));
    lit.current?.setAttribute("d", litPath(raised, m.x));
    dot.current?.setAttribute("cx", m.x.toFixed(1));
    dot.current?.setAttribute("cy", yAt(raised, m.x).toFixed(1));
  };

  const step = (now: number) => {
    const m = motion.current;
    // Un onglet revenu au premier plan ne fait pas sauter le ressort.
    const dt = m.last ? Math.min(0.032, Math.max(0, now - m.last) / 1000) : 0.016;
    m.last = now;
    for (let i = 0; i < 2; i++) {
      const h = dt / 2;
      m.vx += (FOLLOW.k * (m.targetX - m.x) - FOLLOW.c * m.vx) * h;
      m.x = Math.min(end, Math.max(0, m.x + m.vx * h));
      m.va += (RAISE.k * (m.targetA - m.a) - RAISE.c * m.va) * h;
      m.a += m.va * h;
    }
    draw();
    const still = Math.abs(m.targetX - m.x) + Math.abs(m.vx) / 20 < 0.5 && Math.abs(m.targetA - m.a) + Math.abs(m.va) / 20 < 0.005;
    if (still) {
      m.x = m.targetX;
      m.a = m.targetA;
      draw();
      m.frame = 0;
      if (m.lastLap) leave();
    } else m.frame = requestAnimationFrame(step);
  };

  const go = (x: number, a: number) => {
    const m = motion.current;
    m.targetX = x;
    m.targetA = a;
    if (!m.frame) {
      m.last = 0;
      m.frame = requestAnimationFrame(step);
    }
  };

  const calm = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const show = (on: boolean) => {
    motion.current.on = on;
    svg.current?.toggleAttribute("data-on", on);
  };
  /** Où la page a éclairé la crête, ou son début si elle ne s'éclaire pas. */
  const reached = () => {
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (!progress || max <= 0 || !CSS.supports("animation-timeline: scroll()")) return 0;
    return Math.min(end, Math.max(0, left + (window.scrollY / max) * width));
  };
  const enter = (from = 0) => {
    const m = motion.current;
    m.lastLap = false;
    // Encore éclairé (la souris est sortie et revenue) : le point repart d'où il est, il ne saute pas.
    if (!m.on && Number(getComputedStyle(light.current!).opacity) < 0.05) Object.assign(m, { x: calm() ? end : from, vx: 0 });
    show(true);
    if (calm()) Object.assign(m, { targetX: end });
    draw();
  };
  const cursor = (e: PointerEvent) => {
    const box = svg.current!.getBoundingClientRect();
    return Math.min(end, Math.max(0, left + ((e.clientX - box.left) / box.width) * width));
  };
  const tour = () => {
    enter();
    if (!calm()) go(end, 0);
  };
  const leave = (mouse = false) => {
    motion.current.lastLap = false;
    if (!motion.current.on) return;
    show(false);
    if (!calm()) go(progress && mouse ? reached() : motion.current.targetX, 0);
  };

  return (
    <Link
      href="/"
      aria-label={t("Black Alps Transport, accueil", "Black Alps Transport, home")}
      className={`live-logo relative block w-fit ${linkClassName}`}
      onPointerEnter={(e) => (e.pointerType === "mouse" ? enter(reached()) : tour())}
      onPointerMove={(e) => {
        if (e.pointerType !== "mouse" || calm()) return;
        if (!motion.current.on) enter(reached());
        go(cursor(e), 1);
      }}
      // Le doigt est déjà levé quand le tour commence : la lumière l'accompagne jusqu'au bout.
      onPointerLeave={(e) => {
        if (e.pointerType !== "mouse" && motion.current.frame) motion.current.lastLap = true;
        else leave(e.pointerType === "mouse");
      }}
      onFocus={(e) => e.currentTarget.matches(":focus-visible") && tour()}
      onBlur={() => leave()}
    >
      <svg ref={svg} viewBox={viewBox} className={className} fill="currentColor" overflow="visible" aria-hidden="true">
        <path ref={ridge} d={p.ridge} pathLength={1} className={wordmark ? "footer-ridge" : undefined} fill="none" stroke="currentColor" strokeWidth={p.stroke} strokeMiterlimit={8} />
        <g ref={light} className="live-logo-light">
          <path ref={lit} d="" fill="none" stroke="currentColor" strokeWidth={p.stroke * 2} strokeMiterlimit={8} />
          <circle ref={dot} r={p.stroke * 2.1} />
        </g>
        <path d={p.name} />
        {!wordmark && <path d={p.transport} />}
      </svg>
      {progress && (
        <span aria-hidden="true" className="logo-route">
          <svg viewBox={p.viewBox} className={className}>
            <path d={p.ridge} fill="none" stroke="currentColor" strokeWidth={p.stroke * 2} strokeMiterlimit={8} />
          </svg>
        </span>
      )}
    </Link>
  );
}
