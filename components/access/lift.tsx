const GROUND = 280;
const FLOOR = 172;

/**
 * Le Sprinter vu de côté, sa plateforme arrière et une personne en fauteuil, dessinés à leur place d'arrivée.
 * L'attribut data-step du parent les déplace (access.css). Sur téléphone, l'avant du véhicule sort de l'écran.
 */
export function Lift() {
  return (
    <svg viewBox="0 0 480 296" aria-hidden="true" className="lift-scene" fill="none" stroke="currentColor" strokeWidth="2">
      <g className="text-brume" strokeLinejoin="round">
        {/* Caisse, du bas des portes arrière au pare-chocs avant */}
        <path d="M334,214 L342,46 Q344,26 362,26 H664 Q700,26 722,48 L786,116 L852,132 Q884,140 888,170 L892,206 Q893,222 880,222 H832" />
        <path d="M334,214 V222 H381 A49,49 0 0 1 475,222 H738 A49,49 0 0 1 832,222" />
        {/* Vitres, porte coulissante, phare */}
        <path d="M374,52 H496 V112 H362 L365,60 Q366,52 374,52 Z M520,52 H630 V112 H520 Z M654,52 H672 Q692,52 704,64 L750,112 H654 Z" />
        <path d="M508,40 V222 M642,40 V222 M524,136 H546 M660,136 H682 M852,150 H872 Q878,152 880,166 H862 Z" />
        <circle cx="428" cy="241" r="38" /><circle cx="428" cy="241" r="19" />
        <circle cx="785" cy="241" r="38" /><circle cx="785" cy="241" r="19" />
        <path d={`M337,${FLOOR} H508`} strokeDasharray="4 7" />
        <path d={`M322,72 V${GROUND}`} />
      </g>

      {/* D'où vient la plateforme, et par où */}
      <g data-mark="1"><Ghost y={FLOOR} /><path d="M246,196 V252 M234,240 L246,253 L258,240" /></g>
      <g data-mark="2"><path d="M50,226 H138 M125,214 L139,226 L125,238" /></g>
      <g data-mark="3"><Ghost y={GROUND} /><path d="M246,256 V200 M234,212 L246,199 L258,212" /></g>

      <g className="lift-up lift-plate"><path d={`M170,${GROUND - 3.5} H322`} strokeWidth="7" /></g>
      <g className="lift-up lift-rider">
        <g className="lift-roll"><Rider /></g>
      </g>
    </svg>
  );
}

const Ghost = ({ y }: { y: number }) => <path d={`M170,${y - 3.5} H322`} strokeDasharray="6 7" />;

/** Tournée vers le véhicule, posée sur la plateforme. Les roues tournent avec le chemin parcouru. */
const Rider = () => (
  <g transform={`translate(236 ${GROUND - 7})`} strokeLinecap="round" strokeLinejoin="round">
    <circle cy="-27" r="26" strokeWidth="3" />
    <path className="lift-wheel" d="M0,-3 V-51 M-20.8,-39 L20.8,-15 M-20.8,-15 L20.8,-39" strokeWidth="1.5" />
    <circle cx="43" cy="-8" r="7" strokeWidth="3" />
    <path d="M-28,-84 H-17 L-10,-42 H27 L36,-15 H50" strokeWidth="3" />
    <circle cx="-1" cy="-113" r="11" fill="currentColor" stroke="none" />
    <path d="M-3,-91 L2,-53 H27 L37,-23" strokeWidth="11" />
    <path d="M-1,-86 L12,-68 L26,-68" strokeWidth="6" />
  </g>
);
