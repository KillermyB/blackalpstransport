/**
 * QR code qui compose le numéro : sur un ordinateur, on ne peut pas appeler, sur le téléphone à côté, si.
 * Version 2, correction Q, figé : 25 lignes de 25 modules, en hexadécimal (qrcode-generator, hors dépôt).
 * tests/vcard.test.ts le décode et échoue si le numéro de lib/site.ts change : il faut alors le régénérer.
 */
export const callCode =
  "1fc6e7f 104a241 174d85d 175b25d 174a35d 1054d41 1fd557f 001ea00 0c4fa68 089e2cd 0479fdd 1101452 04d0ec1 048dec5 1c46b49 0639260 1fee3f9 0011b17 1fc2551 104b510 174cff3 174403a 175933f 1051f60 1fc6bf1".split(" ");

export const SIZE = 25;
export const isDark = (x: number, y: number) => ((parseInt(callCode[y], 16) >> (SIZE - 1 - x)) & 1) === 1;

const corners = [[0, 0], [SIZE - 7, 0], [0, SIZE - 7]] as const;
const inCorner = (x: number, y: number) => corners.some(([cx, cy]) => x >= cx && x < cx + 7 && y >= cy && y < cy + 7);

/** Les modules voisins se rejoignent en strates horizontales, comme les couches d'une roche. */
function strata(): string {
  let d = "";
  for (let y = 0; y < SIZE; y++) {
    for (let x = 0; x < SIZE; x++) {
      const from = x;
      while (x < SIZE && isDark(x, y) && !inCorner(x, y)) x++;
      if (x > from) d += `M${from + 0.5} ${y + 0.5}h${x - from - 1 || 0.001}`;
    }
  }
  return d;
}

/** Le blanc autour du code (quatre modules) fait partie du dessin : sans lui, un lecteur peut hésiter. */
export function CallCode({ label, className = "" }: { label: string; className?: string }) {
  return (
    <svg viewBox={`-4 -4 ${SIZE + 8} ${SIZE + 8}`} role="img" aria-label={label} className={`rounded-card bg-neige text-laque ${className}`}>
      <path d={strata()} fill="none" stroke="currentColor" strokeWidth="0.9" strokeLinecap="round" />
      {corners.map(([x, y]) => (
        <g key={`${x}-${y}`}>
          <rect x={x + 0.5} y={y + 0.5} width="6" height="6" rx="1.1" fill="none" stroke="currentColor" />
          <rect x={x + 2} y={y + 2} width="3" height="3" rx="0.6" fill="currentColor" />
        </g>
      ))}
    </svg>
  );
}
