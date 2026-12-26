import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { ALT_MAX, VIEW_W, areaPath, describe, formatDuration, linePath, sample } from "@/components/routes/geometry";
import { destinations } from "@/lib/routes";
import "./stations.css";

/** De la plus proche à la plus lointaine, en temps de route. */
const ids = ["crans-montana", "verbier", "saas-fee", "zermatt"];
const stations = ids.map((id) => destinations.find((d) => d.id === id)!);
const longest = Math.max(...stations.map((s) => s.km));

/** Fenêtre d'altitude commune aux quatre tracés, en mètres. */
const LOW = 420;
const HIGH = 1860;

/** Quatre montées dessinées à la même échelle : la largeur dit la distance, la hauteur dit l'altitude. */
export function Stations() {
  return (
    <section aria-labelledby="stations" className="bg-neige">
      <div className="wrap section-y">
        <h2 id="stations" className="display-xl" data-reveal>De la plaine aux stations</h2>
        <ul className="stations mt-10 lg:mt-14">
          {stations.map((s) => {
            const alts = sample(s);
            const end = alts[alts.length - 1];
            return (
              <li key={s.id} className="station">
                <div data-reveal role="img" aria-label={describe(s)} className="station-climb" style={{ "--w": s.km / longest } as React.CSSProperties}>
                  <svg viewBox={`0 ${ALT_MAX - HIGH} ${VIEW_W} ${HIGH - LOW}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
                    <path d={areaPath(alts)} className="fill-laque" />
                    <path d={linePath(alts)} fill="none" className="stroke-laque" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span aria-hidden className="station-summit" style={{ bottom: `${((end - LOW) / (HIGH - LOW)) * 100}%` }} />
                </div>
                <div className="station-text">
                  <h3 className="display-md whitespace-nowrap">
                    {/* Le lien couvre le dessin et son texte. */}
                    <Link prefetch={false} href={`/reservation?arrivee=${encodeURIComponent(s.name)}`} className="station-link">
                      {s.name}<span className="sr-only">&nbsp;: réserver</span>
                    </Link>
                  </h3>
                  <p className="nums station-figures">{formatDuration(s.minutes)}{s.onward ? `, ${s.onward}` : ""}</p>
                  <ArrowRight aria-hidden size={22} strokeWidth={1.5} className="station-arrow" />
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
