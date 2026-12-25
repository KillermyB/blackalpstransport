import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { CSSProperties } from "react";
import { box, granges, land, legs, trips } from "@/components/contact/map-data";
import { formatDuration } from "@/components/routes/geometry";
import { destinations, origin, type Destination } from "@/lib/routes";
import "./map.css";

/** Une destination ajoutée à lib/routes.ts entre dans la liste ; sur la carte, il lui faut aussi un tracé. */
const drawn = destinations.filter((d) => trips[d.id]);
const byTime = [...destinations].sort((a, b) => a.minutes - b.minutes);
const bookingHref = (d: Destination) => `/reservation?depart=${encodeURIComponent(origin.name)}&arrivee=${encodeURIComponent(d.name)}`;

/** Où se pose chaque nom autour de son point, pour ne couvrir ni un trajet ni un voisin. */
const side: Record<string, string> = {
  "crans-montana": "up", verbier: "down", "saas-fee": "right", zermatt: "down", "sion-aeroport": "low",
  "geneve-aeroport": "right", lausanne: "up", berne: "right", "milan-malpensa": "left", "zurich-aeroport": "right",
};
const spot = ([x, y]: [number, number]) => ({ left: `${(x / box.width) * 100}%`, top: `${(y / box.height) * 100}%` }) as CSSProperties;

/** Une ligne de la liste ou un nom de la carte, survolé ou au clavier, allume le même trajet. Aucun script. */
const lights = drawn
  .map(({ id }) => {
    const on = `.gmap:has([data-to="${id}"]:is(:hover,:focus-visible,:active))`;
    return `${on} [data-lit="${id}"]{opacity:1;clip-path:circle(75% at var(--home)) view-box;transition:opacity 80ms,clip-path 900ms var(--ease-route)}`
      + `${on} .gmap-name[data-to="${id}"]{--on:1}${on} .gmap-name[data-to="${id}"] b{display:inline}${on} .gmap-name[data-to="${id}"]::before{background:var(--color-lueur)}${on} .gmap-row[data-to="${id}"]::before{transform:none}`;
  })
  .join("");

/** La carte des trajets : le Valais en noir, Granges allumé, et la vraie route vers chaque destination. */
export function GrangesMap() {
  return (
    <section aria-labelledby="carte-titre" className="gmap overflow-x-clip bg-neige pt-16 lg:pt-28">
      <style href="gmap-lights" precedence="medium">{lights}</style>
      <div className="grid lg:grid-cols-[1fr_66vw] lg:grid-rows-[auto_1fr]">
        <div className="gmap-edge">
          <h2 id="carte-titre" className="display-md">En route depuis Granges</h2>
          <p className="mt-3 max-w-[36ch] text-granit">Durées indicatives, sans trafic. Choisissez une destination pour préparer votre demande.</p>
        </div>

        <div aria-hidden="true" className="gmap-sheet lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <div className="gmap-plan" style={{ aspectRatio: `${box.width} / ${box.height}`, "--home": `${(granges[0] / box.width) * 100}% ${(granges[1] / box.height) * 100}%` } as CSSProperties}>
            <svg viewBox={`0 0 ${box.width} ${box.height}`} className="absolute inset-0 h-full w-full" fill="none" strokeLinejoin="round" strokeLinecap="round">
              <defs>
                <clipPath id="gmap-vs"><path d={land.valais} /></clipPath>
                <path id="gmap-roads" d={Object.values(legs).join("")} />
                {drawn.map((d) => <path key={d.id} id={`gmap-${d.id}`} d={trips[d.id].via.map((leg) => legs[leg]).join("")} />)}
              </defs>
              <path d={land.suisse} className="fill-givre stroke-brume" strokeWidth="2" />
              <path d={land.valais} className="fill-laque" />
              <path d={land.lacs} className="gmap-water" />
              <path d={land.rhone} className="gmap-river" />
              <use href="#gmap-roads" className="gmap-road" />
              <g clipPath="url(#gmap-vs)"><use href="#gmap-roads" className="gmap-road gmap-road-vs" /></g>
              {drawn.map(({ id }) => (
                <g key={id} data-lit={id} className="gmap-lit">
                  <use href={`#gmap-${id}`} className="stroke-lueur-fonce" />
                  <g clipPath="url(#gmap-vs)"><use href={`#gmap-${id}`} className="stroke-lueur" /></g>
                </g>
              ))}
            </svg>
            {drawn.map((d) => (
              <Link key={d.id} href={bookingHref(d)} prefetch={false} tabIndex={-1} data-to={d.id} className={`gmap-name gmap-${side[d.id]}`} style={spot(trips[d.id].at)}>
                <span>{d.name}<b className="nums">{formatDuration(d.minutes)}</b></span>
              </Link>
            ))}
            <span className="gmap-home" style={spot(granges)}><span>{origin.name}</span></span>
          </div>
        </div>

        <div className="gmap-edge pt-6">
          <ul className="gmap-list">
            {byTime.map((d) => (
              <li key={d.id}>
                <Link href={bookingHref(d)} prefetch={false} data-to={d.id} className="gmap-row">
                  <span className="sr-only">Réserver un trajet vers </span>
                  <span>{d.name}</span>
                  <span className="nums text-granit">{formatDuration(d.minutes)}{d.onward && <span className="small">, {d.onward}</span>}</span>
                </Link>
              </li>
            ))}
            <li>
              <Link href="/reservation" className="gmap-row">
                <span>Une autre adresse</span> <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
              </Link>
            </li>
          </ul>
          <p className="small mt-5 text-granit">
            Tracés simplifiés. Fond Natural Earth, localités{" "}
            <a href="https://www.geonames.org/" target="_blank" rel="noopener noreferrer" className="underline decoration-current/40 underline-offset-4 hover:decoration-current">GeoNames</a> (CC&nbsp;BY&nbsp;4.0).
          </p>
        </div>
      </div>
    </section>
  );
}
