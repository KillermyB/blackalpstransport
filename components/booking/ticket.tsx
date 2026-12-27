"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";
import { useLang } from "@/components/site/lang";
import { Photo } from "@/components/ui/photo";
import { shortName, type VehicleId } from "@/lib/fleet";
import type { PhotoName } from "@/lib/media";
import { party, rowLines, tripRows, tripTypeLabel, type Draft } from "./draft";
import { line, railLeft, relief } from "./route-rail";

type Season = "hiver" | "printemps" | "ete" | "automne";
const seasons: Season[] = ["hiver", "hiver", "printemps", "printemps", "printemps", "ete", "ete", "ete", "automne", "automne", "automne", "hiver"];

/** Le véhicule choisi, dans la saison du voyage. */
const views: Record<VehicleId, Record<Season, PhotoName>> = {
  "classe-s": { hiver: "s-aviation", printemps: "s-porte-ouverte", ete: "s-lac", automne: "s-route" },
  "classe-v": { hiver: "v-hiver", printemps: "v-printemps", ete: "v-montagnes", automne: "v-automne-face" },
  sprinter: { hiver: "sprinter-hiver", printemps: "sprinter-aeroport-sion", ete: "sprinter-prairie", automne: "sprinter-montagnes" },
  pmr: { hiver: "pmr-exterieur", printemps: "pmr-exterieur", ete: "pmr-exterieur", automne: "pmr-rampe" },
};

/** Cadrages propres à cet écran, où le bas de la photo passe derrière le trait. */
const framing: Partial<Record<PhotoName, string>> = { "sprinter-hiver": "50% 95%", "s-lac": "48% 62%" };

const ease = "cubic-bezier(0.22, 1, 0.36, 1)";

/**
 * L'écran de fin reprend le trait des questions : il descend, la photo du véhicule se lève
 * derrière lui, puis le texte arrive. Page rechargée ou mouvement réduit : tout est déjà là.
 */
export function Arrival({ draft, long, children }: { draft: Draft; /** Un paragraphe de plus sous le trajet */ long?: boolean; children: ReactNode }) {
  const { lang } = useLang();
  const road = useRef<SVGSVGElement>(null);
  const photo = useRef<HTMLDivElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const path = line(relief(draft));
  const view = views[draft.vehicule ?? "classe-v"][seasons[(Number(draft.date.slice(5, 7)) || 1) - 1]];

  useLayoutEffect(() => {
    const from = railLeft();
    if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let gone = false;
    const { top, height } = road.current!.getBoundingClientRect();
    road.current!.animate(
      [{ transform: `translateY(${from.top - top - window.scrollY}px) scaleY(${from.height / height})` }, { transform: "none" }],
      { duration: 700, easing: ease },
    );
    text.current!.animate([{ opacity: 0, transform: "translateY(0.75rem)" }, { opacity: 1, transform: "none" }], { duration: 480, delay: 420, easing: ease, fill: "backwards" });
    // La photo ne se lève qu'une fois arrivée, et jamais avant que le trait soit presque en place.
    const frame = photo.current!;
    const img = frame.querySelector("img")!;
    frame.style.clipPath = "inset(100% 0 0)";
    const settled = new Promise((done) => window.setTimeout(done, 340));
    void Promise.all([img.decode().catch(() => {}), settled]).then(() => {
      frame.style.clipPath = "";
      if (!gone) frame.animate([{ clipPath: "inset(100% 0 0)" }, { clipPath: "inset(0)" }], { duration: 640, easing: ease });
    });
    return () => { gone = true; };
  }, []);

  return (
    <div className="booking-panel trip-end text-center" data-long={long || undefined} data-legs={draft.type === "aller-retour" ? 2 : 1}>
      <div className="relative mx-auto max-w-[60rem]">
        <div ref={photo} className="trip-photo">
          <Photo lang={lang} name={view} focus={framing[view]} alt="" sizes="(max-width: 767px) 92vw, (max-height: 736px) 440px, 576px" className="size-full" priority />
        </div>
        <svg ref={road} viewBox="0 0 1200 220" preserveAspectRatio="none" aria-hidden="true" fill="none" className="booking-relief absolute inset-x-0 bottom-0 w-full overflow-visible">
          <path d={`${path} L1200,226 L0,226 Z`} fill="var(--color-laque)" />
          <path d={path} stroke="currentColor" strokeWidth="2.5" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
      </div>
      <div ref={text}>{children}</div>
    </div>
  );
}

/** Le trajet demandé, tel qu'on le relit avant de ranger son téléphone : où, quand, puis le reste. */
export function TripLines({ draft: d }: { draft: Draft }) {
  const { lang, t } = useLang();
  const { trip, schedule } = tripRows(d, lang);
  const chartered = d.type === "mise-a-disposition";
  const [from, to] = [d.depart.trim(), d.arrivee.trim()];
  const lasting = `${d.dureeHeures}\u00A0${t("heures", "hours")}`;
  const vehicle = d.vehicule && shortName(d.vehicule, lang);
  const noted = trip.filter((r) => ["programme", "panneau", "vol", "bagages"].includes(r.key));
  return (
    <div className="nums mx-auto max-w-[60rem] text-balance [overflow-wrap:anywhere]">
      <p className="trip-line font-medium">{chartered ? `${tripTypeLabel(d.type, lang)}, ${from}` : `${from} → ${to}`}</p>
      {schedule.filter((r) => r.key !== "vehicule").map((r) => (
        <p key={r.label} className="trip-line first-letter:uppercase">
          {r.key === "retour" && `${r.label} `}{r.value}{chartered && `, ${t("pendant", "for")} ${lasting}`}
        </p>
      ))}
      <p className="mt-1.5 text-brume">
        {[
          [...(chartered ? [] : [tripTypeLabel(d.type, lang)]), party(d, lang), vehicle].filter(Boolean).join(", "),
          ...noted.map((r) => rowLines([{ ...r, value: r.value.replace(/[.\s]+$/, "") }], lang)),
        ].join(". ")}
      </p>
    </div>
  );
}
