/**
 * Le ciel de Granges (VS) à un instant donné : positions du soleil, de la lune et des
 * étoiles les plus brillantes. Formules de J. Meeus, « Astronomical Algorithms »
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

/** Part éclairée de la lune (0 à 1) et direction du côté éclairé, en degrés depuis le haut, dans le sens horaire. */
export function moonPhase(ms: number) {
  const sun = sunEquatorial(ms);
  const moon = moonEquatorial(ms);
  const elongation = sin(sun.dec) * sin(moon.dec) + cos(sun.dec) * cos(moon.dec) * cos(sun.ra - moon.ra);
  const s = toHorizon(ms, sun);
  const m = toHorizon(ms, moon);
  const limb = atan2(
    sin(s.azimuth - m.azimuth) * cos(s.altitude),
    cos(m.altitude) * sin(s.altitude) - sin(m.altitude) * cos(s.altitude) * cos(s.azimuth - m.azimuth),
  );
  return { lit: (1 - elongation) / 2, limb: turn(limb) };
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

/** Les étoiles les plus brillantes visibles vers le sud depuis le Valais, avec Orion entier : ascension droite, déclinaison, magnitude. */
const stars: [number, number, number][] = [
  [101.29, -16.72, -1.46], [213.92, 19.18, -0.05], [279.23, 38.78, 0.03], [79.17, 46.0, 0.08], [78.63, -8.2, 0.13],
  [114.83, 5.22, 0.34], [88.79, 7.41, 0.5], [297.7, 8.87, 0.76], [68.98, 16.51, 0.86], [247.35, -26.43, 0.96],
  [201.3, -11.16, 0.97], [116.33, 28.03, 1.14], [344.41, -29.62, 1.16], [310.36, 45.28, 1.25], [152.09, 11.97, 1.4],
  [113.65, 31.89, 1.58], [81.28, 6.35, 1.64], [84.05, -1.2, 1.69], [85.19, -1.94, 1.77], [83.0, -0.3, 2.23], [86.94, -9.67, 2.09],
];

/** Deux tons plats selon la hauteur du soleil : [hauteur, haut du ciel, bas du ciel], dans les couleurs du site. */
const tones: [number, string, string][] = [
  [-16, "#14181b", "#21272b"], // roche, ardoise
  [-9, "#21272b", "#536067"], // ardoise, granit
  [-3, "#21272b", "#f4a261"], // ardoise, lueur
  [2, "#536067", "#f4a261"], // granit, lueur
  [9, "#7d888e", "#bcc5c9"], // granit et brume, brume et givre : assez soutenus pour un soleil blanc
];

const mix = (a: string, b: string, k: number) =>
  `#${[1, 3, 5].map((i) => {
    const [x, y] = [a, b].map((c) => parseInt(c.slice(i, i + 2), 16));
    return Math.round(x + (y - x) * k).toString(16).padStart(2, "0");
  }).join("")}`;

export function skyTones(altitude: number): [string, string] {
  const next = tones.findIndex(([a]) => a > altitude);
  if (next === 0) return [tones[0][1], tones[0][2]];
  if (next < 0) return [tones[tones.length - 1][1], tones[tones.length - 1][2]];
  const [from, to] = [tones[next - 1], tones[next]];
  const k = (altitude - from[0]) / (to[0] - from[0]);
  return [mix(from[1], to[1], k), mix(from[2], to[2], k)];
}

/** Place dans l'image, en pour cent. On regarde vers le sud : l'est à gauche, l'ouest à droite, l'horizon en bas. */
const FIELD = { from: 40, to: 320 };
export function project({ azimuth, altitude }: Position) {
  return { x: ((azimuth - FIELD.from) / (FIELD.to - FIELD.from)) * 100, y: 100 - sin(altitude) * 96 };
}

const clock = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Zurich", hourCycle: "h23", hour: "numeric", minute: "2-digit" });

/** « 8 h 05 », à la minute la plus proche si `round`, en heure suisse. */
export function hourText(ms: number, round = true) {
  const [h, m] = clock.format(round ? Math.round(ms / MINUTE) * MINUTE : ms).split(":");
  return `${Number(h)}\u00A0h\u00A0${m}`;
}

function caption(ms: number, sunUp: boolean, sunAltitude: number, moon: Position, lit: number) {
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
    const moonText = lit > 0.985 ? "La lune est pleine" : `La lune est éclairée à\u00A0${Math.round(lit * 100)}\u00A0%`;
    return `${now} ${moonText}, le soleil se lève à\u00A0${hourText(rise)}.`;
  }
  const moonrise = crossing(moonAt, ms, "rise");
  return moonrise && moonrise < rise
    ? `${now} La lune se lève à\u00A0${hourText(moonrise)}, le soleil à\u00A0${hourText(rise)}.`
    : `${now} La lune est couchée, le soleil se lève à\u00A0${hourText(rise)}.`;
}

export type Sky = {
  tones: [string, string];
  caption: string;
  /** Le soleil le jour, la lune la nuit, rien si la lune est couchée. */
  body: { kind: "sun" | "moon"; x: number; y: number; lit: number; limb: number } | null;
  /** Course du soleil aujourd'hui, seulement quand il est levé. */
  arc: { x: number; y: number }[];
  stars: { x: number; y: number; magnitude: number }[];
};

export function skyAt(ms: number): Sky {
  const sun = sunAt(ms);
  const moon = moonAt(ms);
  const { lit, limb } = moonPhase(ms);
  const sunUp = sun.altitude > EDGE;

  const arc: Sky["arc"] = [];
  if (sunUp) {
    const rise = crossing(sunAt, ms, "rise", -1);
    const set = crossing(sunAt, ms, "set");
    if (rise && set) for (let i = 0; i <= 48; i++) arc.push(project(sunAt(rise + ((set - rise) * i) / 48)));
  }

  const body: Sky["body"] = sunUp
    ? { kind: "sun", ...project(sun), lit: 1, limb: 0 }
    : moon.altitude > EDGE ? { kind: "moon", ...project(moon), lit, limb } : null;

  return {
    tones: skyTones(sun.altitude),
    caption: caption(ms, sunUp, sun.altitude, moon, lit),
    body,
    arc,
    stars: sun.altitude > -8 ? [] : stars.flatMap(([ra, dec, magnitude]) => {
      const p = toHorizon(ms, { ra, dec });
      if (p.altitude < 2 || p.azimuth < FIELD.from || p.azimuth > FIELD.to) return [];
      const place = project(p);
      // La lune, dessinée plus grande que nature, cache les étoiles voisines.
      const hidden = body && Math.abs(place.x - body.x) < 5 && Math.abs(place.y - body.y) < 9;
      return hidden ? [] : [{ ...place, magnitude }];
    }),
  };
}
