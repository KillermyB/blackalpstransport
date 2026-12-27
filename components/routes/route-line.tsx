import type { Destination } from "@/lib/routes";
import { ALT_MAX, VIEW_W, linePath, sample } from "./geometry";

/** Fenêtre d'altitude commune à toutes les routes : Sion reste presque plat, le Simplon dépasse. */
const LOW = 200;
const HIGH = 2020;

/**
 * Le filet d'une ligne, dessiné comme la vraie route depuis Granges. Il prend la largeur, la hauteur
 * et la couleur que lui donne `className` ; pour le tracer, animer `clip-path` sur lui ou son cadre.
 */
export function RouteLine({ route, className = "" }: { route: Destination; className?: string }) {
  // Un point sur deux suffit à un trait de quelques pixels de haut.
  const alts = sample(route).filter((_, i) => i % 2 === 0);
  return (
    <svg
      aria-hidden
      viewBox={`0 ${ALT_MAX - HIGH} ${VIEW_W} ${HIGH - LOW}`}
      preserveAspectRatio="none"
      fill="none"
      className={`overflow-visible ${className}`}
    >
      <path d={linePath(alts)} stroke="currentColor" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
