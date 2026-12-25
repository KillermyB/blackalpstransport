/**
 * Le ciel de Granges (VS) à un instant donné : positions du soleil et de la lune. Formules de J. Meeus, « Astronomical Algorithms »
 * (ch. 25 pour le soleil, 47 abrégé pour la lune). Précision utile ici : la minute.
 * Les levers et couchers sont astronomiques, sur un horizon plat : dans la vallée,
 * les montagnes retardent le lever et avancent le coucher.
 */

export const granges = { lat: 46.26, lon: 7.47 };

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const RAD = Math.PI / 180;
const sin = (d: number) => Math.sin(d * RAD);
const cos = (d: number) => Math.cos(d * RAD);
const asin = (x: number) => Math.asin(Math.min(1, Math.max(-1, x))) / RAD;
const atan2 = (y: number, x: number) => Math.atan2(y, x) / RAD;
const turn = (d: number) => ((d % 360) + 360) % 360;

/** Coordonnées équatoriales, en degrés. `distance` en km, seulement pour la lune. */
type Equatorial = { ra: number; dec: number; distance?: number };
/** Azimut depuis le nord vers l'est, hauteur au-dessus de l'horizon, en degrés. */
export type Position = { azimuth: number; altitude: number };

/** Siècles juliens depuis J2000. Le décalage de 70 s passe du temps universel au temps terrestre. */
const centuries = (ms: number) => ((ms + 70_000) / 86_400_000 + 2440587.5 - 2451545) / 36525;

function fromEcliptic(lon: number, lat: number, t: number): Equatorial {
  const tilt = 23.43929 - 0.0130042 * t + 0.00256 * cos(125.04 - 1934.136 * t);
  return {
    ra: turn(atan2(sin(lon) * cos(tilt) - (sin(lat) / cos(lat)) * sin(tilt), cos(lon))),
    dec: asin(sin(lat) * cos(tilt) + cos(lat) * sin(tilt) * sin(lon)),
  };
}

function sunEquatorial(ms: number): Equatorial {
  const t = centuries(ms);
  const m = 357.52911 + 35999.05029 * t - 0.0001537 * t * t;
  const center =
    (1.914602 - 0.004817 * t) * sin(m) + (0.019993 - 0.000101 * t) * sin(2 * m) + 0.000289 * sin(3 * m);
  const lon = 280.46646 + 36000.76983 * t + 0.0003032 * t * t + center - 0.00569 - 0.00478 * sin(125.04 - 1934.136 * t);
  return fromEcliptic(lon, 0, t);
}

function moonEquatorial(ms: number): Equatorial {
  const t = centuries(ms);
  const l = 218.3164477 + 481267.88123421 * t;
  const d = 297.8501921 + 445267.1114034 * t;
  const m = 357.5291092 + 35999.0502909 * t;
  const a = 134.9633964 + 477198.8675055 * t;
  const f = 93.272095 + 483202.0175233 * t;
  const lon =
    l + 6.288774 * sin(a) + 1.274027 * sin(2 * d - a) + 0.658314 * sin(2 * d) + 0.213618 * sin(2 * a) -
    0.185116 * sin(m) - 0.114332 * sin(2 * f) + 0.058793 * sin(2 * d - 2 * a) + 0.057066 * sin(2 * d - m - a) +
    0.053322 * sin(2 * d + a) + 0.045758 * sin(2 * d - m) - 0.040923 * sin(m - a) - 0.03472 * sin(d) - 0.030383 * sin(m + a);
  const lat =
    5.128122 * sin(f) + 0.280602 * sin(a + f) + 0.277693 * sin(a - f) + 0.173237 * sin(2 * d - f) +
    0.055413 * sin(2 * d - a + f) + 0.046271 * sin(2 * d - a - f) + 0.032573 * sin(2 * d + f) + 0.017198 * sin(2 * a + f);
  const distance =
    385000.56 - 20905.355 * cos(a) - 3699.111 * cos(2 * d - a) - 2955.968 * cos(2 * d) - 569.925 * cos(2 * a) + 246.158 * cos(2 * d - 2 * a);
  return { ...fromEcliptic(lon, lat, t), distance };
}

function toHorizon(ms: number, { ra, dec, distance }: Equatorial): Position {
  const days = ms / 86_400_000 + 2440587.5 - 2451545;
  const hour = 280.46061837 + 360.98564736629 * days + granges.lon - ra;
  const altitude = asin(sin(granges.lat) * sin(dec) + cos(granges.lat) * cos(dec) * cos(hour));
  const azimuth = turn(180 + atan2(sin(hour), cos(hour) * sin(granges.lat) - (sin(dec) / cos(dec)) * cos(granges.lat)));
  // La lune est assez proche pour paraître plus basse depuis le sol que depuis le centre de la Terre.
  return { azimuth, altitude: distance ? altitude - asin(6378.14 / distance) * cos(altitude) : altitude };
}

export const sunAt = (ms: number) => toHorizon(ms, sunEquatorial(ms));
export const moonAt = (ms: number) => toHorizon(ms, moonEquatorial(ms));

/** Part éclairée de la lune, de 0 à 1. */
export function moonLit(ms: number) {
  const sun = sunEquatorial(ms);
  const moon = moonEquatorial(ms);
  return (1 - (sin(sun.dec) * sin(moon.dec) + cos(sun.dec) * cos(moon.dec) * cos(sun.ra - moon.ra))) / 2;
}

/** Bord supérieur du disque sur l'horizon, réfraction comprise. */
const EDGE = -0.833;
const STEP = 10 * MINUTE;

/** Premier lever (ou coucher) après `from`, ou avant si `direction` vaut -1. Null s'il n'y en a pas dans la fenêtre. */
export function crossing(
  at: (ms: number) => Position, from: number, kind: "rise" | "set", direction: 1 | -1 = 1, within = 26 * HOUR,
): number | null {
  const up = (ms: number) => at(ms).altitude > EDGE;
  for (let t = from; Math.abs(t - from) < within; t += direction * STEP) {
    let [low, high] = direction === 1 ? [t, t + STEP] : [t - STEP, t];
    if (up(low) === up(high) || up(high) !== (kind === "rise")) continue;
    while (high - low > 1000) {
      const mid = (low + high) / 2;
      if (up(mid) === up(low)) low = mid;
      else high = mid;
    }
    return high;
  }
  return null;
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", hourCycle: "h23", hour: "numeric", minute: "2-digit" });

/** « 8 h 05 », à la minute la plus proche si `round`, en heure suisse. */
export function hourText(ms: number, round = true) {
  const [h, m] = clock.format(round ? Math.round(ms / MINUTE) * MINUTE : ms).split(":");
  return `${Number(h)}\u00A0h\u00A0${m}`;
}

/** L'heure de Granges et ce que fait le soleil ou la lune à cet instant, en une phrase toujours vraie. */
export function skyCaption(ms: number) {
  const { altitude: sunAltitude } = sunAt(ms);
  const sunUp = sunAltitude > EDGE;
  const moon = moonAt(ms);
  const lit = moonLit(ms);
  const now = `À\u00A0Granges, il est ${hourText(ms, false)}.`;
  if (sunUp) {
    const set = crossing(sunAt, ms, "set");
    return `${now} Le soleil se couche à\u00A0${hourText(set ?? ms)}, plus tôt derrière les montagnes.`;
  }
  const rise = crossing(sunAt, ms, "rise") ?? ms;
  const lastSet = crossing(sunAt, ms, "set", -1);
  if (sunAltitude > -6 && lastSet && ms - lastSet < 2 * HOUR) return `${now} Le soleil s’est couché à\u00A0${hourText(lastSet)}.`;
  if (sunAltitude > -6) return `${now} Le soleil se lève à\u00A0${hourText(rise)}, plus tard au-dessus des montagnes.`;
  if (moon.altitude > EDGE) {
    const moonText = lit > 0.985 ? "La lune est pleine" : lit < 0.015 ? "C’est la nouvelle lune" : `La lune est éclairée à\u00A0${Math.round(lit * 100)}\u00A0%`;
    return `${now} ${moonText}, le soleil se lève à\u00A0${hourText(rise)}.`;
  }
  const moonrise = crossing(moonAt, ms, "rise");
  return moonrise && moonrise < rise
    ? `${now} La lune se lève à\u00A0${hourText(moonrise)}, le soleil à\u00A0${hourText(rise)}.`
    : `${now} La lune est couchée, le soleil se lève à\u00A0${hourText(rise)}.`;
}
