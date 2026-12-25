/**
 * La hauteur du soleil à Granges (VS) à un instant donné. Formules de J. Meeus, « Astronomical Algorithms »
 * (ch. 25), sur un horizon plat.
 */

const granges = { lat: 46.26, lon: 7.47 };

const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const asin = (x: number) => Math.asin(Math.min(1, Math.max(-1, x))) / RAD;
const atan2 = (y: number, x: number) => Math.atan2(y, x) / RAD;
const turn = (d: number) => ((d % 360) + 360) % 360;

/** Coordonnées équatoriales, en degrés. */
type Equatorial = { ra: number; dec: number };
/** Azimut depuis le nord vers l'est, hauteur au-dessus de l'horizon, en degrés. */
type Position = { azimuth: number; altitude: number };

/** Siècles juliens depuis J2000. Le décalage de 70 s passe du temps universel au temps terrestre. */
const centuries = (ms: number) => ((ms + 70_000) / 86_400_000 + 2440587.5 - 2451545) / 36525;

function sunEquatorial(ms: number): Equatorial {
  const t = centuries(ms);
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const center =
    (1.914602 - 0.004817 * t) * sin(m) + (0.019993 - 0.000101 * t) * sin(2 * m) + 0.000289 * sin(3 * m);
  const lon = 280.46646 + 36000.76983 * t + 0.0003032 * t * t + center - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * t);
  const tilt = 23.43929 - 0.0130042 * t + 0.00256 * cos(125.04 - 1934.136 * t);
  return { ra: turn(atan2(sin(lon) * cos(tilt), cos(lon))), dec: asin(sin(tilt) * sin(lon)) };
}

function toHorizon(ms: number, { ra, dec }: Equatorial): Position {
  const days = ms / 86_400_000 + 2440587.5 - 2451545;
  const hour = 280.46061837 + 360.98564736629 * days + granges.lon - ra;
  const altitude = asin(sin(granges.lat) * sin(dec) + cos(granges.lat) * cos(dec) * cos(hour));
  const azimuth = turn(180 + atan2(sin(hour), cos(hour) * sin(granges.lat) - (sin(dec) / cos(dec)) * cos(granges.lat)));
  return { azimuth, altitude };
}

export const sunAt = (ms: number) => toHorizon(ms, sunEquatorial(ms));
