import { pick, type Lang } from "@/lib/i18n";
import type { Destination, RoutePoint } from "@/lib/routes";

/** Haut de l'axe d'altitude, identique pour toutes les destinations. */
export const ALT_MAX = 2100;
/** Largeur interne des tracés ; la hauteur interne vaut ALT_MAX (une unité = un mètre). */
export const VIEW_W = 1000;
export const SAMPLES = 241;

/** Interpolation cubique monotone : passe par chaque point, sans jamais dépasser une altitude connue. */
export function altitudeAt(points: RoutePoint[], km: number): number {
  const last = points.length - 1;
  if (km <= points[0].km) return points[0].alt;
  if (km >= points[last].km) return points[last].alt;
  let i = 0;
  while (km > points[i + 1].km) i++;
  const slope = (k: number) => (points[k + 1].alt - points[k].alt) / (points[k + 1].km - points[k].km);
  const tangent = (k: number) => {
    if (k === 0) return slope(0);
    if (k === last) return slope(last - 1);
    const a = slope(k - 1);
    const b = slope(k);
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const h = points[i + 1].km - points[i].km;
  const t = (km - points[i].km) / h;
  const t2 = t * t;
  const t3 = t2 * t;
  return (
    (2 * t3 - 3 * t2 + 1) * points[i].alt +
    (t3 - 2 * t2 + t) * h * tangent(i) +
    (3 * t2 - 2 * t3) * points[i + 1].alt +
    (t3 - t2) * h * tangent(i + 1)
  );
}

export function sample(d: Destination): number[] {
  return Array.from({ length: SAMPLES }, (_, i) => altitudeAt(d.profile, (i / (SAMPLES - 1)) * d.km));
}

export function linePath(alts: number[]): string {
  const step = VIEW_W / (alts.length - 1);
  return alts.map((a, i) => `${i ? "L" : "M"}${(i * step).toFixed(1)},${(ALT_MAX - a).toFixed(1)}`).join("");
}
export const areaPath = (alts: number[]) => `${linePath(alts)}L${VIEW_W},${ALT_MAX}L0,${ALT_MAX}Z`;

export const highest = (d: Destination) => d.profile.reduce((a, b) => (b.alt > a.alt ? b : a));

export const formatAlt = (m: number) => `${Math.round(m)}\u00A0m`;
export { formatDuration } from "@/components/booking/dates";

/** Équivalent texte du profil. */
export function describe(d: Destination, lang: Lang = "fr"): string {
  const stops = d.profile.filter((p) => p.label).map((p) => `${p.label} ${formatAlt(p.alt)}`).join(", ");
  return pick(lang)(
    `Profil d’altitude de la route de Granges à ${d.name}, ${d.km}\u00A0km\u00A0: ${stops}.`,
    `Elevation profile of the road from Granges to ${d.name}, ${d.km}\u00A0km: ${stops}.`,
  );
}

export const ALT_TICKS = [1000, 1500, 2000];

type Align = "start" | "center" | "end";
export type PlacedLabel = {
  text: string;
  alt: number;
  /** Position horizontale, en pourcentage */
  x: number;
  align: Align;
  /** Distance entre le point et le bas de l'étiquette, en pixels ; négative sous la ligne */
  lift: number;
  role: "origin" | "stop" | "end";
};
export type LabelSize = { width: number; height: number; top: number };
/** Tailles du dessin pour lesquelles les étiquettes sont placées : la largeur est la plus petite de chaque mise en page. */
export const labelSizes = {
  small: { width: 280, height: 240, top: 60 },
  medium: { width: 544, height: 280, top: 60 },
  large: { width: 832, height: 340, top: 60 },
  /** Fenêtre basse d'ordinateur (profile.css) */
  low: { width: 608, height: 216, top: 42 },
} satisfies Record<string, LabelSize>;

const LABEL_H = 38;
const GAP = 10;
/** À l'arrivée, le point que l'on déplace, son liseré et son anneau de focus passent sous le nom. */
const END_GAP = 20;
type Box = { l: number; r: number; b: number; t: number };
const overlap = (a: Box, o: Box) => a.l < o.r && a.r > o.l && a.b < o.t && a.t > o.b;
const grow = (o: Box, x: number, y: number): Box => ({ l: o.l - x, r: o.r + x, b: o.b - y, t: o.t + y });

/**
 * Place les étiquettes le long de la ligne, sans chevauchement, pour une largeur minimale donnée.
 * Granges s'inscrit dans la montagne ; les autres sont au-dessus de la ligne, reliées par une tige.
 * Celles qui ne trouvent pas de place sont omises. Tout est calculé d'avance : rien ne bouge au chargement.
 */
export function placeLabels(d: Destination, { width, height, top }: LabelSize): PlacedLabel[] {
  const perMeter = height / ALT_MAX;
  const peak = highest(d);
  const first = d.profile[0];
  const last = d.profile[d.profile.length - 1];
  const placed: PlacedLabel[] = [];
  // Les graduations, à gauche au-dessus de chaque trait, sont déjà occupées.
  const taken: Box[] = ALT_TICKS.map((a) => ({ l: 0, r: 54, b: a * perMeter, t: a * perMeter + 22 }));

  if (first.label) {
    // Sous la ligne, même quand elle descend aussitôt, sans sortir par le bas.
    let ground = first.alt;
    for (let px = 0; px <= 74; px += 4) ground = Math.min(ground, altitudeAt(d.profile, (px / width) * d.km));
    const lift = Math.round(Math.max(1, ground * perMeter - GAP - LABEL_H) - first.alt * perMeter);
    placed.push({ text: first.label, alt: first.alt, x: 0, align: "start", lift, role: "origin" });
  }

  const rank = (p: RoutePoint) => (p === last ? 0 : p === peak ? 1 : 2);
  const queue = d.profile.filter((p) => p.label && p !== first).sort((a, b) => rank(a) - rank(b));

  for (const p of queue) {
    const end = p === last;
    const text = end && d.onward ? `${p.label}, ${d.onward}` : p.label!;
    const w = Math.max(text.length * 8, 54);
    const cx = (p.km / d.km) * width;
    const y = p.alt * perMeter;

    const attempt = (align: Align) => {
      const l = align === "start" ? cx : align === "end" ? cx - w : cx - w / 2;
      const r = l + w;
      if (l < 0 || r > width) return null;
      let ground = p.alt;
      for (let px = l; px <= r; px += 4) ground = Math.max(ground, altitudeAt(d.profile, (px / width) * d.km));
      let b = ground * perMeter + (end ? END_GAP : GAP);
      for (let n = 0; n < 10; n++) {
        const label: Box = { l, r, b, t: b + LABEL_H };
        const stem: Box = { l: cx - 1, r: cx + 1, b: y, t: b };
        if (label.t > height + top) return null;
        const hit = taken.find((o) => overlap(label, grow(o, 10, 5)));
        if (hit) {
          b = hit.t + 6;
          continue;
        }
        // Une tige qui traverse une étiquette, ou trop longue, ne se lit plus.
        if (b - y > 90 || taken.some((o) => overlap(stem, grow(o, 6, 0)))) return null;
        return { align, b, label, stem };
      }
      return null;
    };

    const options = (end ? (["end"] as const) : (["center", "end", "start"] as const)).map(attempt).filter((o) => o !== null);
    if (!options.length) continue;
    const lowest = Math.min(...options.map((o) => o.b));
    const best = options.find((o) => o.b - lowest < 8)!;
    taken.push(best.label, best.stem);
    placed.push({ text, alt: p.alt, x: (p.km / d.km) * 100, align: best.align, lift: Math.round(best.b - y), role: end ? "end" : "stop" });
  }
  return placed.sort((a, b) => a.x - b.x);
}
