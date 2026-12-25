import { TextLink } from "@/components/service/text-link";
import { ALT_MAX, VIEW_W, areaPath, describe, formatAlt, formatDuration, linePath, sample } from "@/components/routes/geometry";
import { destinations } from "@/lib/routes";
import "./stations.css";

const ids = ["crans-montana", "saas-fee", "zermatt", "verbier"];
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
        <div data-reveal className="grid gap-x-12 gap-y-5 lg:grid-cols-12 lg:items-end">
          <h2 id="stations" className="display-xl lg:col-span-7">De la plaine aux stations</h2>
          <div className="lg:col-span-5">
            <p className="max-w-[48ch]">
              Les skis et les valises voyagent avec vous. Les quatre routes sont dessinées à la même échelle, depuis Granges.
            </p>
            <TextLink href="/#trajet-saas-fee" className="mt-1">Parcourir ces routes</TextLink>
          </div>
        </div>
        <ul className="stations mt-10 lg:mt-16">
          {stations.map((s) => {
            const alts = sample(s);
            const end = alts[alts.length - 1];
            const arrival = s.profile[s.profile.length - 1].label;
            return (
              <li key={s.id} className="station">
                <div role="img" aria-label={describe(s)} className="station-climb" style={{ "--w": s.km / longest } as React.CSSProperties}>
                  <svg viewBox={`0 ${ALT_MAX - HIGH} ${VIEW_W} ${HIGH - LOW}`} preserveAspectRatio="none" aria-hidden className="absolute inset-0 h-full w-full">
                    <path d={areaPath(alts)} className="fill-laque" />
                    <path d={linePath(alts)} fill="none" className="stroke-laque" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                  </svg>
                  <span
                    aria-hidden
                    className="absolute left-full size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-neige ring-2 ring-laque"
                    style={{ bottom: `${((end - LOW) / (HIGH - LOW)) * 100}%` }}
                  />
                </div>
                <div className="station-text">
                  <h3 className="display-md whitespace-nowrap">{s.name}</h3>
                  <p className="nums station-figures">{formatDuration(s.minutes)}, {s.km}&nbsp;km</p>
                  <p className="nums station-more text-granit">Arrivée à {formatAlt(end)}{s.onward ? `, à ${arrival}` : ""}</p>
                  <p className="station-more mt-1 text-granit sm:mt-3">{s.note}</p>
                  <TextLink href={`/reservation?arrivee=${encodeURIComponent(s.name)}`} className="sm:mt-1">
                    Réserver<span className="sr-only"> un trajet vers {s.name}</span>
                  </TextLink>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
