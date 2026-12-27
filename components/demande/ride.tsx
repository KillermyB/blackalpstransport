import { Route } from "lucide-react";
import type { ReactNode } from "react";
import { formatDuration } from "@/components/booking/dates";
import { knownRoute } from "@/components/booking/places";
import { sample } from "@/components/routes/geometry";
import { RIDGE_LINE } from "@/components/ui/ridge";
import { readBoard } from "@/lib/booking/board";
import { flightRows } from "@/lib/booking/flights";
import { knownRoad } from "@/lib/booking/time";
import type { TripMail } from "@/lib/email/types";
import { vehicleById } from "@/lib/fleet";
import { dayOf, distance, hoursOf, mapsHref, momentOf, nightOf, people, timeOf } from "./text";

/** Profil d'altitude de la route demandée, dans le cadre 1200 × 220 de la crête ; la crête du logo sinon. */
function ridgeOf(trip?: TripMail) {
  const leg = trip?.trajets[0];
  const route = leg?.arrivee ? knownRoute(leg.depart, leg.arrivee) : undefined;
  if (!leg || !route) return RIDGE_LINE;
  const alts = sample(route).filter((_, i) => i % 6 === 0);
  if (knownRoute("", leg.arrivee) !== route) alts.reverse();
  const low = Math.min(...alts);
  const span = Math.max(700, Math.max(...alts) - low);
  const points = alts.map((a, i) => `${((i / (alts.length - 1)) * 1200).toFixed(0)},${(196 - ((a - low) / span) * 186).toFixed(0)}`);
  return `M${points.join(" L")}`;
}

/** Limite entre le noir et la neige : le relief de ce trajet-là. */
export function RideRidge({ trip, className = "" }: { trip?: TripMail; className?: string }) {
  const line = ridgeOf(trip);
  return (
    <svg viewBox="0 0 1200 224" preserveAspectRatio="none" aria-hidden="true" fill="none" className={`-mb-px block h-12 w-full sm:h-24 lg:h-36 ${className}`}>
      <path d={`${line} L1200,226 L0,226 Z`} fill="var(--color-neige)" />
    </svg>
  );
}

const soft = "text-(--soft)";

function Fact({ label, wide, children }: { label: string; wide?: boolean; children: ReactNode }) {
  return (
    <div className={wide ? "col-span-2" : ""}>
      <dt className={`small ${soft}`}>{label}</dt>
      <dd className="nums font-medium leading-snug [overflow-wrap:anywhere]">{children}</dd>
    </div>
  );
}

/** Le trajet : l'heure en très grand, puis la route, puis à bord. `as` : niveau du titre dans la page. */
export function Ride({ trip, now, as: Title, big = false }: { trip: TripMail; now: number; as: "h1" | "h2"; big?: boolean }) {
  const [out, back] = trip.trajets;
  const { panneau } = readBoard(trip.message);
  const road = knownRoad(out.depart, out.arrivee);
  const chartered = trip.type === "mise-a-disposition";
  const place = out.depart.length + out.arrivee.length > 90 ? "text-[1.0625rem] font-medium leading-snug" : "text-[1.25rem] font-medium leading-snug lg:text-[1.5rem]";
  return (
    <div className="@container min-w-0">
      <Title>
        <span className={`flex flex-wrap gap-x-2.5 font-medium leading-snug ${big ? "text-[1.1875rem] lg:text-[1.5rem]" : ""}`}>
          <span className="first-letter:uppercase inline-block">{dayOf(out.debut)}{nightOf(out.debut)}</span>{" "}
          <span className={`font-normal ${soft}`}>{distance(out.debut, now) || "déjà passé"}</span>
        </span>{" "}
        <span
          className={`nums -ml-[0.04em] block whitespace-nowrap font-[340] tracking-[-0.045em] [font-stretch:125%] ${
            big ? "mt-1 text-[min(25cqw,9rem,30svh)] leading-[0.98] lg:text-[min(23cqw,12rem)] lg:leading-[0.95]" : "text-[3.25rem] leading-[1.1] lg:text-[4.5rem]"
          }`}
        >
          {timeOf(out.debut)}
        </span>
      </Title>

      <dl className="mt-3 grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1 lg:mt-8 lg:gap-y-2.5">
        <dt className={`small ${soft}`}>De</dt>
        <dd className={`${place} [overflow-wrap:anywhere]`}>{out.depart}</dd>
        {out.arrivee && (
          <>
            <dt className={`small ${soft}`}>À</dt>
            <dd className={`${place} [overflow-wrap:anywhere]`}>{out.arrivee}</dd>
          </>
        )}
        {chartered && (
          <>
            <dt className={`small ${soft}`}>Durée</dt>
            <dd className="font-medium leading-snug">{hoursOf(out)}&nbsp;heures, mise à disposition</dd>
          </>
        )}
        {back && (
          <>
            <dt className={`small ${soft}`}>Retour</dt>
            <dd className="nums font-medium leading-snug first-letter:uppercase">{momentOf(back.debut)}{nightOf(back.debut)}</dd>
          </>
        )}
      </dl>
      {out.arrivee && !chartered && (
        <p className={`flex flex-wrap items-center gap-x-4 ${soft}`}>
          {road && <span className="nums small">{road.km}&nbsp;km, {formatDuration(road.minutes)} sans trafic</span>}
          <a href={mapsHref(out.depart, out.arrivee)} target="_blank" rel="noopener noreferrer" className="small inline-flex min-h-11 items-center gap-2 underline underline-offset-4">
            <Route aria-hidden size={16} strokeWidth={1.5} /> Itinéraire
          </a>
        </p>
      )}

      <dl className={`grid grid-cols-2 gap-x-6 gap-y-3 border-t border-current/20 pt-3.5 ${chartered ? "mt-4" : "mt-1"} lg:mt-6 lg:gap-y-5 lg:pt-6`}>
        <Fact label="Véhicule">{vehicleById(trip.vehicule).name.replace("Mercedes ", "")}</Fact>
        <Fact label={trip.passagers > 1 ? "Passagers" : "Passager"}>{people(trip)}</Fact>
        {flightRows(trip).map((r) => r.value && <Fact key={r.label} label={r.label}>{r.value}</Fact>)}
        {trip.langue === "en" && <Fact label="Langue du client">Anglais</Fact>}
        {panneau && <Fact label="Nom sur le panneau" wide={panneau.length > 24}>{panneau}</Fact>}
        {trip.bagages && <Fact label="Bagages" wide={trip.bagages.length > 40}>{trip.bagages}</Fact>}
      </dl>
    </div>
  );
}
