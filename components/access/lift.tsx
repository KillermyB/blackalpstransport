import type { CSSProperties } from "react";

const GROUND = 280;
const FLOOR = 172;
const from = (value: string) => ({ "--from": value }) as CSSProperties;

/** L'arrière du Sprinter vu de côté, la plateforme et une personne en fauteuil. Le texte de l'étape dit la même chose. */
export function Lift({ step }: { step: 0 | 1 | 2 }) {
  return (
    <svg viewBox="0 0 480 296" aria-hidden="true" className="block h-auto w-full" fill="none" stroke="currentColor" strokeWidth="2">
      <path d={`M0,${GROUND} H480`} className="text-brume" />

      <g className="text-brume">
        <path d="M480,26 H362 Q344,26 342,46 L334,208 H372 A56,56 0 0 1 480,204" />
        <path d="M480,52 H374 Q366,52 365,60 L362,112 H480" />
        <circle cx="428" cy="236" r="44" />
        <circle cx="428" cy="236" r="22" />
        <path d={`M337,${FLOOR} H480`} strokeDasharray="4 7" />
        <path d={`M322,72 V${GROUND}`} />
      </g>

      {step === 0 && (
        <>
          <Ghost y={FLOOR} />
          <path className="lift-arrow" d="M246,196 V252 M234,240 L246,253 L258,240" />
          <g className="lift-move" style={from("0, -108px")}><Platform y={GROUND} /></g>
          <Rider x={76} y={GROUND} />
        </>
      )}
      {step === 1 && (
        <>
          <Platform y={GROUND} />
          <path className="lift-arrow" d="M38,226 H126 M113,214 L127,226 L113,238" />
          <g className="lift-move" style={from("-160px, 0")}><Rider x={236} y={GROUND - 7} /></g>
        </>
      )}
      {step === 2 && (
        <>
          <Ghost y={GROUND} />
          <path className="lift-arrow" d="M246,256 V200 M234,212 L246,199 L258,212" />
          <g className="lift-move" style={from("0, 108px")}><Platform y={FLOOR} /><Rider x={236} y={FLOOR - 7} /></g>
        </>
      )}
    </svg>
  );
}

/** `y` : le dessous de la plateforme */
const Platform = ({ y }: { y: number }) => (
  <path d={`M170,${y - 3.5} H322`} stroke="var(--color-lueur)" strokeWidth="7" />
);
const Ghost = ({ y }: { y: number }) => (
  <path d={`M170,${y - 3.5} H322`} stroke="var(--color-lueur)" strokeDasharray="6 7" />
);

/** Tournée vers le véhicule. `x` : l'axe de la grande roue, `y` : le sol sous les roues. */
const Rider = ({ x, y }: { x: number; y: number }) => (
  <g transform={`translate(${x} ${y})`} strokeLinecap="round" strokeLinejoin="round">
    <circle cy="-27" r="26" strokeWidth="3" />
    <circle cx="43" cy="-8" r="7" strokeWidth="3" />
    <path d="M-28,-84 H-17 L-10,-42 H27 L36,-15 H50" strokeWidth="3" />
    <circle cx="-1" cy="-113" r="11" fill="currentColor" stroke="none" />
    <path d="M-3,-91 L2,-53 H27 L37,-23" strokeWidth="11" />
    <path d="M-1,-86 L12,-68 L26,-68" strokeWidth="6" />
  </g>
);
