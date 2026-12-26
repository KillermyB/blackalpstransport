import { Photo } from "@/components/ui/photo";
import type { VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import { tripRows, type Draft } from "./draft";
import { draftRoute, line, relief } from "./route-rail";

type Season = "hiver" | "printemps" | "ete" | "automne";
const seasons: Season[] = ["hiver", "hiver", "printemps", "printemps", "printemps", "ete", "ete", "ete", "automne", "automne", "automne", "hiver"];

/** Le véhicule choisi, dans la saison du voyage. */
const views: Record<VehicleId, Record<Season, PhotoName>> = {
  "classe-s": { hiver: "s-aviation", printemps: "s-porte-ouverte", ete: "s-lac", automne: "s-route" },
  "classe-v": { hiver: "v-hiver", printemps: "v-printemps", ete: "v-montagnes", automne: "v-automne-face" },
  sprinter: { hiver: "sprinter-hiver", printemps: "sprinter-montagnes", ete: "sprinter-foret", automne: "sprinter-coteaux" },
  pmr: { hiver: "pmr-exterieur", printemps: "pmr-exterieur", ete: "pmr-exterieur", automne: "pmr-rampe" },
};

/** La photo du véhicule, coupée par le relief du trajet demandé. */
export function TripPhoto({ draft }: { draft: Draft }) {
  const { route, reversed } = draftRoute(draft);
  const path = line(relief(route, reversed));
  const month = Number(draft.date.slice(5, 7)) || 1;
  return (
    <div className="booking-photo relative mx-auto w-full max-w-[30rem] overflow-hidden rounded-t-card">
      <Photo name={views[draft.vehicule ?? "classe-v"][seasons[month - 1]]} alt="" sizes="(max-width: 639px) 92vw, 480px" className="size-full" />
      <svg viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true" fill="none" className="absolute inset-x-0 -bottom-px h-[38%] w-full">
        <path d={`${path} L1200,224 L0,224 Z`} fill="var(--color-laque)" />
        <path d={path} stroke="var(--color-neige)" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
      </svg>
    </div>
  );
}

/** Le trajet demandé, ligne par ligne. */
export function TripRows({ draft }: { draft: Draft }) {
  const { trip, schedule } = tripRows(draft);
  return (
    <dl className="mx-auto flex max-w-[48rem] flex-wrap justify-center gap-x-10 gap-y-3.5">
      {[...trip, ...schedule].map((r) => (
        <div key={r.label}>
          <dt className="small text-brume">{r.label}</dt>
          <dd className="nums font-medium leading-snug [overflow-wrap:anywhere] first-letter:uppercase">{r.label === "Véhicule" ? r.value.replace("Mercedes ", "") : r.value}</dd>
        </div>
      ))}
    </dl>
  );
}
