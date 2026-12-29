/**
 * Le Versant en volume : deux lames d'acier, une route entre elles. Aucun accès au navigateur ici.
 *
 * Chaque lame est un toit de pente constante posé sur son contour, comme un biseau taillé : la hauteur d'un point
 * est sa distance au bord. Les arêtes se calculent exactement, sans fichier 3D à télécharger.
 */

type V = readonly [number, number];
type Cubic = readonly [V, V, V, V];

export const HEIGHT = 360;
export const HALF = 212;
/** Pente des biseaux : 0,55, soit 29°. */
export const SLOPE = 0.55;

/** Les deux bords de la route, du sommet à la base. y vers le bas, la base à 0 : les tracés du logo en SVG. */
export const roadEdges: Record<"left" | "right", readonly Cubic[]> = {
  left: [[[0, -360], [-4, -262], [8, -226], [-24, -172]], [[-24, -172], [-60, -112], [-92, -84], [-92, 0]]],
  right: [[[0, -360], [16, -258], [48, -208], [17, -148]], [[17, -148], [-10, -96], [0, -66], [0, 0]]],
};

const add = (a: V, b: V, k = 1): V => [a[0] + b[0] * k, a[1] + b[1] * k];
const dot = (a: V, b: V) => a[0] * b[0] + a[1] * b[1];
const unit = (a: V): V => { const l = Math.hypot(a[0], a[1]) || 1; return [a[0] / l, a[1] / l]; };
const mix = (a: V, b: V, t: number): V => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Un pli de la tôle : du bord (`foot`) à l'arête (`ridge`). `n` : vers l'intérieur de la lame ; `m` : la même chose de l'autre côté de l'arête. */
export type Ruling = { foot: V; ridge: V; n: V; m: V };

/** Les trois faces d'une lame : côté route, côté extérieur, dessous. */
export function blade(side: "left" | "right", steps = 40): Record<"inner" | "outer" | "bottom", Ruling[]> {
  const s = side === "left" ? -1 : 1;
  const apex: V = [0, -HEIGHT];
  const corner: V = [s * HALF, 0];
  const edge = unit(add(corner, apex, -1));
  const out: V = [-edge[1] * s, edge[0] * s];
  const up: V = [0, -1];

  const points: { p: V; n: V; rOut: number; rUp: number }[] = [];
  roadEdges[side].forEach(([a, b, c, d], i) => {
    for (let j = i ? 1 : 0; j <= steps; j++) {
      const t = j / steps;
      const u = 1 - t;
      const p: V = [0, 1].map((k) => u ** 3 * a[k] + 3 * u * u * t * b[k] + 3 * u * t * t * c[k] + t ** 3 * d[k]) as unknown as V;
      const g = unit([0, 1].map((k) => u * u * (b[k] - a[k]) + 2 * u * t * (c[k] - b[k]) + t * t * (d[k] - c[k])) as unknown as V);
      const n: V = [g[1] * s, -g[0] * s];
      // Le centre du cercle qui touche la route et l'autre bord : c'est là que passe l'arête.
      points.push({ p, n, rOut: dot(add(p, apex, -1), out) / (1 - dot(n, out)), rUp: -p[1] / (1 - dot(n, up)) });
    }
  });

  // L'endroit où les trois faces se rejoignent.
  const k = points.findIndex((q) => q.rUp < q.rOut);
  const [q, w] = [points[k - 1], points[k]];
  const gap = (v: typeof q) => v.rUp - v.rOut;
  const t = gap(q) / (gap(q) - gap(w));
  const jn = unit(mix(q.n, w.n, t));
  const jp = mix(q.p, w.p, t);
  const joint = add(jp, jn, q.rOut + (w.rOut - q.rOut) * t);

  const inner: Ruling[] = [
    ...points.slice(0, k).map(({ p, n, rOut }) => ({ foot: p, ridge: add(p, n, rOut), n, m: out })),
    { foot: jp, ridge: joint, n: jn, m: out },
    { foot: jp, ridge: joint, n: jn, m: up },
    ...points.slice(k).map(({ p, n, rUp }) => ({ foot: p, ridge: add(p, n, rUp), n, m: up })),
  ];
  const onOuter = (r: V): V => add(r, out, -dot(add(r, apex, -1), out));
  const hip = [0, 1].map((h) => mix(joint, corner, h));
  const outer: Ruling[] = [
    ...inner.slice(0, k + 1).map(({ ridge, n }) => ({ foot: onOuter(ridge), ridge, n: out, m: n })),
    ...hip.map((ridge) => ({ foot: onOuter(ridge), ridge, n: out, m: up })),
  ];
  const bottom: Ruling[] = [
    ...hip.toReversed().map((ridge) => ({ foot: [ridge[0], 0] as V, ridge, n: up, m: out })),
    ...inner.slice(k + 1).map(({ ridge, n }) => ({ foot: [ridge[0], 0] as V, ridge, n: up, m: n })),
  ];
  return { inner, outer, bottom };
}

/** Par sommet : position (3), normale (3), normale adoucie sur l'arête (3), normale adoucie sur le bord (3), distances au bord et à l'arête (2). */
export const STRIDE = 14;

/** Le volume entier, taillé devant et derrière, en triangles. y vers le haut, la base à 0. */
export function mesh(steps = 40): Float32Array {
  const data: number[] = [];
  const k = 1 / Math.hypot(1, SLOPE);
  for (const side of ["left", "right"] as const)
    for (const face of Object.values(blade(side, steps)))
      for (const z of [1, -1]) {
        const vertex = ({ foot, ridge, n, m }: Ruling, high: boolean) => {
          const [x, y] = high ? ridge : foot;
          const width = Math.hypot(ridge[0] - foot[0], ridge[1] - foot[1]);
          const normal = (v: V) => [-SLOPE * v[0] * k, SLOPE * v[1] * k, z * k];
          const [a, b] = [normal(n), normal(m)];
          const crest = a.map((v, i) => v + b[i]);
          const l = Math.hypot(...crest);
          data.push(x, -y, high ? z * SLOPE * width : 0, ...a, ...crest.map((v) => v / l), -n[0], n[1], 0, high ? width : 0, high ? 0 : width);
        };
        for (let i = 1; i < face.length; i++) {
          const [a, b] = [face[i - 1], face[i]];
          vertex(a, false); vertex(a, true); vertex(b, true);
          vertex(a, false); vertex(b, true); vertex(b, false);
        }
      }
  return new Float32Array(data);
}
