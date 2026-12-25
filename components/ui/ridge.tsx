/** Crête du logo Black Alps, retracée. ViewBox 1200 × 220. */
export const RIDGE_LINE =
  "M0,176 C12,166 30,159 45,159 L70,160 C82,160 92,148 105,137 C125,120 140,108 155,107 C168,108 175,114 192,115 C215,115 240,100 258,87 C265,79 272,73 280,73 C298,73 308,88 318,101 C332,118 350,127 372,131 C390,134 405,138 413,150 L420,156 L486,195 L546,158 L560,164 C590,138 620,108 652,90 C668,81 680,77 693,75 L723,94 L843,20 L876,27 L902,5 L920,23 C980,68 1020,102 1060,142 C1090,175 1115,195 1150,206 C1165,210 1178,211 1200,211";

/** Petite crête, à utiliser avec parcimonie (pied de page, page 404). */
export function RidgeMark({ className = "" }: { className?: string }) {
  return (
    <svg viewBox="0 0 1200 220" className={className} fill="none" aria-hidden="true">
      <path d={RIDGE_LINE} stroke="currentColor" strokeWidth="8" strokeLinejoin="round" strokeLinecap="round" />
    </svg>
  );
}
