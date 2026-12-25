import type { ReactNode } from "react";
import "./road-end.css";

/**
 * Pages sans issue. La route est celle de Granges à Täsch, avec ses vraies altitudes (lib/routes.ts) :
 * là-haut, les voitures ne vont pas plus loin. Points recopiés ici, car la page d'erreur voyage avec toutes les autres.
 */
const road: [km: number, alt: number][] = [[0, 510], [17, 633], [36, 658], [44, 800], [52, 1120], [61, 1406], [65, 1442]];
const at = ([km, alt]: [number, number]) => [+(km * 13.5).toFixed(1), +(292 - (alt - 510) * 0.24).toFixed(1)] as const;
const line = road.map((p) => at(p).join(" ")).join("L");
const [endX, endY] = at(road[road.length - 1]);
/** Erreur : la route est coupée entre Viège et Stalden. */
const cut = { from: 540, to: 650 };

type Props = {
  /** Deux groupes de mots, un par ligne sur téléphone. */
  title: [string, string];
  text: ReactNode;
  /** `fin` : la route s'arrête (404). `coupee` : elle est interrompue (erreur). */
  road: "fin" | "coupee";
  children: ReactNode;
};

export function RoadEnd({ title, text, road: state, children }: Props) {
  return (
    <>
      <section className="road-end bg-laque text-neige">
        <div className="wrap pt-28 lg:pt-36">
          <h1 className="road-title">{title.map((words) => <span key={words}>{words} </span>)}</h1>
        </div>
        <div aria-hidden className="road-view" data-road={state}>
          <svg viewBox="0 0 1200 320" preserveAspectRatio="none">
            <path d={`M${line}L1200 6V322H0Z`} className="road-ground" />
            {state === "fin" ? (
              <>
                <path d={`M${endX} ${endY}L1200 6`} className="road-rail" />
                <path d={`M${line}`} className="road-line" />
              </>
            ) : (
              <path d={`M${line}L1200 6`} className="road-line" />
            )}
          </svg>
          {state === "fin" && (
            <>
              <span className="road-stop" style={{ left: `${endX / 12}%`, top: `${endY / 3.2}%` }} />
              <span className="road-place" style={{ right: `${100 - endX / 12}%`, top: `${endY / 3.2}%` }}>Täsch</span>
            </>
          )}
          {state === "coupee" && <span className="road-gap" style={{ left: `${cut.from / 12}%`, width: `${(cut.to - cut.from) / 12}%` }} />}
        </div>
      </section>
      <section className="bg-neige">
        <div className="wrap grid gap-x-12 gap-y-10 pb-20 pt-8 lg:grid-cols-12 lg:pb-28 lg:pt-10">
          <div className="lead max-w-[38ch] lg:col-span-5">{text}</div>
          <div className="lg:col-span-6 lg:col-start-7">{children}</div>
        </div>
      </section>
    </>
  );
}

/** Une ligne de la liste des issues : le lien en grand, sa précision à droite. */
export const exitRow =
  "group display-md flex min-h-16 w-full items-center justify-between gap-6 border-b border-encre/20 py-3 text-left transition-colors duration-200 hover:border-encre [&>svg]:shrink-0";
