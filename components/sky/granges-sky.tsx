"use client";

import { useEffect, useId, useRef, useState, type ReactNode } from "react";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { skyAt, type Sky } from "@/lib/sky";

/** Avant le premier calcul, et sans JavaScript : un crépuscule sans astre ni heure. */
const still: Sky = {
  tones: ["#21272b", "#536067"],
  caption: "Le ciel de Granges, en regardant vers le sud.",
  body: null,
  arc: [],
  stars: [],
};

/** Demi-disque éclairé et terminateur, dans un cercle de rayon 1, le côté éclairé vers le haut. */
const moonPath = (lit: number) => `M-1,0A1,1 0 0 1 1,0A1,${Math.abs(1 - 2 * lit).toFixed(3)} 0 0 ${lit < 0.5 ? 0 : 1} -1,0Z`;

/**
 * Le ciel au-dessus de Granges, à la minute : le soleil sur sa course du jour, ou la lune
 * dans sa phase, derrière la crête du logo. Quand la montagne cache l'astre, il reste son contour.
 */
export function GrangesSky() {
  const root = useRef<HTMLDivElement>(null);
  const clip = useId();
  const [sky, setSky] = useState(still);
  const { tones: [high, low], body } = sky;

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let near = false;
    const update = () => {
      clearTimeout(timer);
      if (!near || document.hidden) return;
      const now = Date.now();
      setSky(skyAt(now));
      timer = setTimeout(update, 60_000 - (now % 60_000) + 50);
    };
    const io = new IntersectionObserver(([entry]) => { near = entry.isIntersecting; update(); }, { rootMargin: "25% 0px" });
    if (root.current) io.observe(root.current);
    document.addEventListener("visibilitychange", update);
    return () => {
      clearTimeout(timer);
      io.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);

  const arc = sky.arc.map(({ x, y }, i) => `${i ? "L" : "M"}${(x * 12).toFixed(1)},${(y * 10).toFixed(1)}`).join("");
  const mountain = <path d={`${RIDGE_LINE} V224 H0 Z`} transform="translate(0 585) scale(1 1.86)" />;

  return (
    <div ref={root}>
      <div aria-hidden className="relative h-[clamp(13rem,30vw,27rem)] overflow-hidden" style={{ background: high }}>
        <div className="absolute inset-x-0 bottom-0 h-[36%]" style={{ background: low }} />
        {sky.stars.map((s, i) => {
          const size = `${(3.4 - s.magnitude * 0.7).toFixed(1)}px`;
          return <span key={i} className="absolute -translate-1/2 rounded-full bg-neige" style={{ left: `${s.x}%`, top: `${s.y}%`, width: size, height: size }} />;
        })}
        {arc && (
          <svg viewBox="0 0 1200 1000" preserveAspectRatio="none" className="absolute inset-0 size-full">
            <path d={arc} fill="none" stroke="var(--color-laque)" strokeOpacity="0.4" vectorEffect="non-scaling-stroke" />
          </svg>
        )}
        {body && (
          <Disc x={body.x} y={body.y}>
            {body.kind === "sun"
              ? <circle r="0.98" fill="var(--color-neige)" stroke="var(--color-laque)" strokeOpacity="0.4" vectorEffect="non-scaling-stroke" />
              : <path d={moonPath(body.lit)} transform={`rotate(${body.limb.toFixed(1)})`} fill="var(--color-neige)" />}
          </Disc>
        )}
        <svg viewBox="0 0 1200 1000" preserveAspectRatio="none" className="absolute inset-0 size-full text-laque">
          <clipPath id={clip}>{mountain}</clipPath>
          <g fill="currentColor">{mountain}</g>
          {arc && (
            <g clipPath={`url(#${clip})`}>
              <path d={arc} fill="none" stroke="var(--color-neige)" strokeOpacity="0.25" vectorEffect="non-scaling-stroke" />
            </g>
          )}
        </svg>
        {body && (
          <Disc x={body.x} y={body.y}>
            <circle r="0.98" fill="none" stroke="var(--color-neige)" strokeOpacity="0.4" vectorEffect="non-scaling-stroke" />
          </Disc>
        )}
        <div className="absolute inset-x-0 bottom-0 h-px bg-neige/20" />
      </div>
      <div className="wrap pt-5">
        <p className="nums min-h-[3lh] text-neige/80 min-[24rem]:min-h-[2lh] md:min-h-[1lh]">{sky.caption}</p>
      </div>
    </div>
  );
}

function Disc({ x, y, children }: { x: number; y: number; children: ReactNode }) {
  return (
    <svg
      viewBox="-1 -1 2 2"
      className="absolute size-[clamp(1.75rem,3.4vw,3rem)] -translate-1/2 overflow-visible"
      style={{ left: `${x.toFixed(2)}%`, top: `${y.toFixed(2)}%` }}
    >
      {children}
    </svg>
  );
}
