import { destinations } from "@/lib/routes";
import { ALT_MAX, VIEW_W, areaPath, describe, linePath, sample } from "./geometry";

/**
 * Petit profil fixe d'une destination, par exemple dans le résumé de réservation.
 * Même échelle d'altitude que la grande version. `id` inconnu : rien n'est affiché.
 */
export function RouteProfile({ id, tone = "dark", className = "h-24" }: { id: string; tone?: "dark" | "light"; className?: string }) {
  const d = destinations.find((x) => x.id === id);
  if (!d) return null;
  const alts = sample(d);
  const end = (alts[alts.length - 1] / ALT_MAX) * 100;
  const dark = tone === "dark";
  return (
    <div role="img" aria-label={describe(d)} className={`relative w-full ${className}`}>
      <svg viewBox={`0 0 ${VIEW_W} ${ALT_MAX}`} preserveAspectRatio="none" aria-hidden="true" className="absolute inset-0 h-full w-full overflow-visible">
        <path d={areaPath(alts)} className={dark ? "fill-ardoise" : "fill-givre"} />
        <path d={linePath(alts)} fill="none" strokeWidth="1.75" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className={dark ? "stroke-neige" : "stroke-encre"} />
      </svg>
      <span aria-hidden="true" className={`absolute right-0 size-2.5 translate-x-1/2 translate-y-1/2 rounded-full ${dark ? "bg-lueur" : "bg-lueur-fonce"}`} style={{ bottom: `${end}%` }} />
    </div>
  );
}
