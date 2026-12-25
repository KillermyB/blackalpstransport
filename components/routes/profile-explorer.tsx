"use client";

import { ArrowRight } from "lucide-react";
import { useEffect, useMemo, useRef, useState, type PointerEvent } from "react";
import { ButtonLink } from "@/components/ui/button";
import { destinations, origin, type Destination } from "@/lib/routes";
import {
  ALT_MAX, ALT_TICKS, VIEW_W, altitudeAt, areaPath, describe, formatAlt, formatDuration, highest, linePath, placeLabels, sample,
  type PlacedLabel,
} from "./geometry";
import "./profile.css";

/** Trois mises en page d'étiquettes, choisies par la largeur du graphique (requêtes de conteneur). */
const layouts = [
  { size: { width: 280, height: 240, top: 60 }, show: "@min-[34rem]:hidden" },
  { size: { width: 544, height: 280, top: 60 }, show: "hidden @min-[34rem]:block @min-[52rem]:hidden" },
  { size: { width: 832, height: 340, top: 60 }, show: "hidden @min-[52rem]:block" },
];

const pct = (alt: number) => (alt / ALT_MAX) * 100;
const firstAlts = sample(destinations[0]);

function Label({ l }: { l: PlacedLabel }) {
  const end = l.role === "end";
  const shift = l.align === "center" ? "-translate-x-1/2 text-center" : l.align === "end" ? "-translate-x-full text-right" : l.role === "origin" ? "translate-x-2.5" : "";
  return (
    <>
      {l.role === "stop" && (
        <span className="absolute w-px bg-neige/35" style={{ left: `${l.x}%`, bottom: `${pct(l.alt)}%`, height: l.lift - 3 }} />
      )}
      <span
        className={`absolute whitespace-nowrap text-[0.9375rem] leading-[19px] ${shift} ${end ? "font-medium text-lueur" : "text-neige"}`}
        style={{ left: `${l.x}%`, bottom: `calc(${pct(l.alt)}% + ${l.lift}px)` }}
      >
        {l.text}
        <span className={`nums block ${end ? "" : "text-brume"}`}>{formatAlt(l.alt)}</span>
      </span>
    </>
  );
}

function Chart({ d, changed }: { d: Destination; changed: boolean }) {
  const line = useRef<SVGPathElement>(null);
  const area = useRef<SVGPathElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const shown = useRef(firstAlts);
  const [scrub, setScrub] = useState<number | null>(null);
  const labels = useMemo(() => layouts.map((x) => placeLabels(d, x.size)), [d]);

  // Les tracés sont écrits directement dans le DOM : React ne redessine rien pendant le mouvement.
  useEffect(() => {
    const from = shown.current;
    const to = sample(d);
    const draw = (alts: number[]) => {
      shown.current = alts;
      line.current?.setAttribute("d", linePath(alts));
      area.current?.setAttribute("d", areaPath(alts));
      if (dot.current) dot.current.style.bottom = `${pct(alts[alts.length - 1])}%`;
    };
    if (from.every((a, i) => a === to[i])) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return draw(to);
    let frame = 0;
    let start = 0;
    const tick = (now: number) => {
      start ||= now;
      const t = Math.min(1, (now - start) / 700);
      const eased = 1 - (1 - t) ** 4;
      draw(t === 1 ? to : to.map((a, i) => from[i] + (a - from[i]) * eased));
      if (t < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [d]);

  const track = (e: PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    setScrub(Math.min(1, Math.max(0, (e.clientX - box.left) / box.width)));
  };
  const clear = () => setScrub(null);
  const scrubAlt = scrub === null ? 0 : altitudeAt(d.profile, scrub * d.km);

  return (
    <div className="@container">
      <div
        role="img"
        aria-label={describe(d)}
        className="relative cursor-crosshair touch-pan-y select-none pt-[60px]"
        onPointerDown={track}
        onPointerMove={track}
        onPointerLeave={clear}
        onPointerUp={(e) => e.pointerType !== "mouse" && clear()}
        onPointerCancel={clear}
      >
        <div aria-hidden="true" className="relative h-[240px] @min-[34rem]:h-[280px] @min-[52rem]:h-[340px]">
          {ALT_TICKS.map((a) => (
            <div key={a} className="absolute inset-x-0 border-t border-neige/10" style={{ bottom: `${pct(a)}%` }}>
              <span className="nums absolute bottom-0.5 left-0 text-[0.9375rem] leading-5 text-brume">{formatAlt(a)}</span>
            </div>
          ))}
          <svg viewBox={`0 0 ${VIEW_W} ${ALT_MAX}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full overflow-visible">
            <path ref={area} d={areaPath(firstAlts)} className="fill-ardoise/65" />
            <path ref={line} d={linePath(firstAlts)} fill="none" strokeWidth="2" strokeLinejoin="round" vectorEffect="non-scaling-stroke" className="stroke-neige" />
          </svg>

          <div key={d.id} className={`${changed ? "profile-labels" : ""}`}>
            <div className={`transition-opacity duration-200 ${scrub === null ? "" : "opacity-15"}`}>
              {layouts.map((x, i) => (
                <div key={x.show} className={x.show}>
                  {labels[i].map((l) => <Label key={l.text} l={l} />)}
                </div>
              ))}
            </div>
          </div>
          <span
            ref={dot}
            className="absolute right-0 size-3 translate-x-1/2 translate-y-1/2 rounded-full bg-lueur ring-4 ring-laque"
            style={{ bottom: `${pct(firstAlts[firstAlts.length - 1])}%` }}
          />

          {scrub !== null && (
            <div className="pointer-events-none absolute inset-y-0 w-px" style={{ left: `${scrub * 100}%` }}>
              <span className="absolute inset-x-0 -top-6 bottom-0 bg-neige/50" />
              <span className="absolute left-1/2 size-2.5 -translate-x-1/2 translate-y-1/2 rounded-full bg-neige" style={{ bottom: `${pct(scrubAlt)}%` }} />
              <span
                className="nums absolute -top-[54px] whitespace-nowrap text-[1.0625rem] font-medium leading-6"
                style={{ transform: `translateX(-${scrub * 100}%)` }}
              >
                {formatAlt(scrubAlt)}<span className="font-normal text-brume">, km {Math.round(scrub * d.km)}</span>
              </span>
            </div>
          )}
        </div>
        <div aria-hidden="true" className="nums flex justify-between border-t border-neige/20 pt-2 text-[0.9375rem] text-brume">
          <span>0</span>
          <span>{d.km}&nbsp;km</span>
        </div>
      </div>
    </div>
  );
}

function Figure({ term, value, detail }: { term: string; value: string; detail?: string }) {
  return (
    <div className="flex flex-col">
      <dt className="small text-brume">{term}</dt>
      <dd>
        <span className="nums block whitespace-nowrap text-[clamp(1.75rem,1.1rem+2.4vw,3.25rem)] font-[340] leading-[1.15] tracking-[-0.02em] [font-stretch:110%]">{value}</span>
        {detail && <span className="small mt-1 block text-brume">{detail}</span>}
      </dd>
    </div>
  );
}

/** Signature du site : la crête du logo devient le profil d'altitude du trajet choisi. */
export function ProfileExplorer() {
  const [id, setId] = useState(destinations[0].id);
  const [changed, setChanged] = useState(false);
  const list = useRef<HTMLDivElement>(null);
  const d = destinations.find((x) => x.id === id) ?? destinations[0];
  const top = highest(d);

  const choose = (next: string, el: HTMLElement) => {
    setId(next);
    setChanged(true);
    // Sur mobile, ramène l'élément choisi au centre de la bande sans faire défiler la page.
    const row = list.current;
    const item = el.closest("label");
    if (!row || !item || row.scrollWidth <= row.clientWidth) return;
    row.scrollTo({
      left: item.offsetLeft - (row.clientWidth - item.offsetWidth) / 2,
      behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
    });
  };

  return (
    <section aria-labelledby="trajets-titre" className="section-y overflow-x-clip bg-laque text-neige">
      <div className="wrap">
        <div data-reveal className="max-w-[46rem]">
          <h2 id="trajets-titre" className="display-lg">Distances et durées depuis Granges</h2>
          <p className="lead mt-5 max-w-[52ch] text-neige/80">
            Choisissez une destination pour voir la distance, la durée et le profil d’altitude de la route.
          </p>
        </div>

        <div className="mt-10 grid gap-x-14 gap-y-10 lg:mt-14 lg:grid-cols-[17rem_minmax(0,1fr)] xl:gap-x-20">
          <fieldset className="min-w-0">
            <legend className="sr-only">Destination au départ de Granges</legend>
            <div
              ref={list}
              className="profile-tabs relative -mx-[clamp(1.25rem,4vw,4rem)] flex overflow-x-auto overscroll-x-contain px-[clamp(1.25rem,4vw,4rem)] max-lg:gap-x-6 lg:mx-0 lg:block lg:overflow-visible lg:border-t lg:border-neige/15 lg:px-0"
            >
              {destinations.map((x) => (
                <label
                  key={x.id}
                  className="group relative flex min-h-12 shrink-0 cursor-pointer items-center justify-between gap-4 whitespace-nowrap border-b-2 border-transparent text-brume transition-colors duration-200 ease-route hover:text-neige has-checked:border-lueur has-checked:text-neige has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-neige lg:border-b lg:border-neige/15 lg:has-checked:border-neige/15"
                >
                  <input
                    type="radio"
                    name="trajet"
                    value={x.id}
                    checked={x.id === d.id}
                    onChange={(e) => choose(x.id, e.currentTarget)}
                    className="absolute inset-0 m-0 h-full w-full cursor-pointer appearance-none opacity-0"
                  />
                  <span className="flex items-center gap-3">
                    <span aria-hidden="true" className="hidden size-2 rounded-full bg-neige/20 transition-colors duration-200 group-has-checked:bg-lueur lg:block" />
                    {x.name}
                  </span>
                  <span aria-hidden="true" className="nums small hidden lg:block">{formatDuration(x.minutes)}</span>
                </label>
              ))}
            </div>
          </fieldset>

          <div className="min-w-0">
            <Chart d={d} changed={changed} />
            <div className="mt-8 grid gap-x-12 gap-y-8 border-neige/15 xl:grid-cols-[auto_minmax(0,1fr)]">
              <dl className="grid grid-cols-2 gap-x-8 gap-y-6 sm:grid-cols-[auto_auto_auto] sm:justify-start sm:gap-x-12">
                <Figure term="Distance" value={`${d.km}\u00A0km`} />
                <Figure term="Durée" value={formatDuration(d.minutes)} />
                <Figure term="Point le plus haut" value={formatAlt(top.alt)} detail={top.label ?? origin.name} />
              </dl>
              <div className="xl:justify-self-end">
                <p className="max-w-[40ch] min-h-[5.1rem]">{d.note}</p>
                <ButtonLink
                  href={`/reservation?depart=${encodeURIComponent(origin.name)}&arrivee=${encodeURIComponent(d.name)}`}
                  className="mt-5"
                >
                  Réserver ce trajet <ArrowRight aria-hidden size={18} strokeWidth={1.5} />
                </ButtonLink>
              </div>
            </div>
            <p className="small mt-8 text-brume">Distances et durées indicatives, sans trafic. Profils simplifiés.</p>
            <p aria-live="polite" className="sr-only">
              {changed && `${d.name}\u00A0: ${d.km} kilomètres, ${formatDuration(d.minutes)}, point le plus haut ${top.alt} mètres.`}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
