import { sample } from "@/components/routes/geometry";
import { Photo } from "@/components/ui/photo";
import { RIDGE_LINE } from "@/components/ui/ridge";
import type { VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import type { Destination } from "@/lib/routes";
import { formatDuration } from "./dates";
import { tripRows, type Draft, type Row } from "./draft";
import { knownRoute, normalize } from "./places";

type Season = "hiver" | "printemps" | "ete" | "automne";
const seasons: Season[] = ["hiver", "hiver", "printemps", "printemps", "printemps", "ete", "ete", "ete", "automne", "automne", "automne", "hiver"];

/** Le véhicule choisi, dans la saison du voyage. */
const views: Record<VehicleId, Record<Season, PhotoName>> = {
  "classe-s": { hiver: "s-aviation", printemps: "s-porte-ouverte", ete: "s-lac", automne: "s-route" },
  "classe-v": { hiver: "v-hiver", printemps: "v-printemps", ete: "v-montagnes", automne: "v-automne-face" },
  sprinter: { hiver: "sprinter-hiver", printemps: "sprinter-montagnes", ete: "sprinter-foret", automne: "sprinter-coteaux" },
  pmr: { hiver: "pmr-exterieur", printemps: "pmr-exterieur", ete: "pmr-exterieur", automne: "pmr-rampe" },
};

export function Rows({ rows, className = "" }: { rows: Row[]; className?: string }) {
  return (
    <dl className={`grid gap-x-6 gap-y-3.5 ${className}`}>
      {rows.map((r) => (
        <div key={r.label}>
          <dt className="small text-brume">{r.label}</dt>
          <dd className="nums font-medium leading-snug [overflow-wrap:anywhere] first-letter:uppercase">{r.label === "Véhicule" ? r.value.replace("Mercedes ", "") : r.value}</dd>
        </div>
      ))}
    </dl>
  );
}

/** Profil d'altitude du trajet, ramené au cadre 1200 × 220 de la crête du logo. */
function profilePath(route: Destination, reversed: boolean) {
  const alts = sample(route).filter((_, i) => i % 6 === 0);
  if (reversed) alts.reverse();
  const low = Math.min(...alts);
  const span = Math.max(700, Math.max(...alts) - low);
  return `M${alts.map((a, i) => `${((i / (alts.length - 1)) * 1200).toFixed(0)},${(196 - ((a - low) / span) * 186).toFixed(0)}`).join(" L")}`;
}

/** Par paires : trajet et passagers, départ et arrivée, aller et retour. */
const order = ["Trajet", "Passagers", "Départ", "Arrivée", "Programme", "Date", "Aller", "Retour", "Véhicule"];
const rank = (r: Row) => (order.includes(r.label) ? order.indexOf(r.label) : order.length);

/**
 * La course en une image : la photo du véhicule est coupée par la crête du
 * logo, qui devient le profil d'altitude dès que le trajet est connu.
 */
export function Ticket({ draft, month }: { draft: Draft; month: number }) {
  const route = knownRoute(draft.depart, draft.arrivee);
  const both = draft.depart.trim() && draft.arrivee.trim();
  const shownRoute = both ? route : undefined;
  const reversed = !!route && knownRoute("", draft.arrivee) !== route;
  const other = normalize(reversed ? draft.arrivee : draft.depart);
  const line = shownRoute ? profilePath(shownRoute, reversed) : RIDGE_LINE;
  const view = views[draft.vehicule ?? "classe-v"][seasons[month - 1]];
  const { trip, schedule } = tripRows(draft);
  // Zermatt : la voiture s'arrête à Täsch, d'où que l'on vienne.
  const last = [draft.arrivee, draft.depart].filter((p) => p.trim()).map((p) => knownRoute("", p)).find((r) => r?.onward);
  return (
    <div className="overflow-hidden rounded-card bg-laque text-neige">
      <div className="relative">
        <Photo key={view} name={view} alt="" sizes="(max-width: 1023px) 92vw, 420px" className="ticket-photo ticket-frame aspect-[4/3]" />
        <svg key={line} viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true" fill="none" className="ticket-photo absolute inset-x-0 -bottom-px h-[38%] w-full">
          <path d={`${line} L1200,224 L0,224 Z`} fill="var(--color-laque)" />
          <path d={line} stroke={shownRoute ? "var(--color-lueur)" : "var(--color-neige)"} strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div className="px-6 pb-7 pt-3 sm:px-7">
        <h2 className="display-md">{both ? "Votre trajet" : "Votre demande"}</h2>
        {shownRoute && (
          <p className="small nums mt-1.5 text-brume">
            {other.includes("granges") ? "" : "Depuis Granges\u00A0: "}
            {shownRoute.km}&nbsp;km, environ {formatDuration(shownRoute.minutes)} sans trafic
          </p>
        )}
        {last && <p className="small mt-1.5 max-w-[44ch] text-brume">{last.note}</p>}
        <Rows rows={[...trip, ...schedule].sort((a, b) => rank(a) - rank(b))} className="mt-5 grid-cols-2" />
      </div>
    </div>
  );
}
