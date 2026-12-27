import { ArrowRight } from "lucide-react";
import Image, { type StaticImageData } from "next/image";
import Link from "next/link";
import { formatAlt, formatDuration } from "@/components/routes/geometry";
import { home, priceOf } from "@/lib/prices";
import { destinations } from "@/lib/routes";
import { reliefs, type Relief } from "./relief";
import cransMontana from "./relief/crans-montana.svg";
import saasFee from "./relief/saas-fee.svg";
import verbier from "./relief/verbier.svg";
import zermatt from "./relief/zermatt.svg";
import "./stations.css";

/** De la plus proche à la plus lointaine, en temps de route. */
const curves: [id: keyof typeof reliefs, file: StaticImageData][] = [
  ["crans-montana", cransMontana], ["verbier", verbier], ["saas-fee", saasFee], ["zermatt", zermatt],
];
const stations = curves.map(([id, file]) => ({ ...destinations.find((d) => d.id === id)!, file, relief: reliefs[id] as Relief, price: priceOf(home, id) }));

/** Quatre cartes à la même échelle : les courbes de niveau autour de la station, et la route qui y monte. */
export function Stations() {
  return (
    <section aria-labelledby="stations" className="bg-neige">
      <div className="wrap section-y">
        <h2 id="stations" className="display-xl" data-reveal>De la plaine aux stations</h2>
        <ul className="stations mt-10 lg:mt-14">
          {stations.map((s) => {
            const { road, rail, end, marks } = s.relief;
            const stop = s.profile[s.profile.length - 1];
            return (
              <li key={s.id} className="station">
                <div
                  data-reveal
                  role="img"
                  aria-label={`Carte du relief autour de ${s.name}. La route monte de Granges à ${stop.label}, ${formatAlt(stop.alt)} d’altitude, en ${s.km}\u00A0km.`}
                  className="station-map"
                  style={{ "--x": `${end[0] / 10}%`, "--y": `${end[1] / 10}%` } as React.CSSProperties}
                >
                  <Image src={s.file} alt="" className="station-relief" />
                  <Image src={s.file} alt="" className="station-relief station-wave" />
                  <svg viewBox="0 0 1000 1000" aria-hidden className="station-way">
                    {marks.map((m) => (
                      <text key={m.alt} transform={`translate(${m.x} ${m.y}) rotate(${m.angle})`} dy="0.35em">{m.alt}</text>
                    ))}
                    <path d={road} pathLength={1} className="station-road station-halo" />
                    <path d={road} pathLength={1} className="station-road" />
                    {rail && <path d={rail} className="station-rail" />}
                    <circle cx={end[0]} cy={end[1]} r={20} />
                  </svg>
                </div>
                <div className="station-text">
                  <h3 className="display-md whitespace-nowrap">
                    {/* Le lien couvre la carte et son texte. */}
                    <Link prefetch={false} href={`/reservation?arrivee=${encodeURIComponent(s.name)}`} className="station-link">
                      {s.name}<span className="sr-only">&nbsp;: réserver</span>
                    </Link>
                  </h3>
                  <p className="nums">{formatDuration(s.minutes)}{s.onward ? `, ${s.onward}` : ""}{s.price && <span className="block">{s.price}</span>}</p>
                  <ArrowRight aria-hidden size={22} strokeWidth={1.5} className="station-arrow" />
                </div>
              </li>
            );
          })}
        </ul>
        <p className="station-credit">
          Routes&nbsp;: © contributeurs{" "}
          <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a>, Overture Maps.
          Relief&nbsp;: données Copernicus financées par l’Union européenne (EU-DEM), USGS (SRTM).
        </p>
      </div>
    </section>
  );
}
