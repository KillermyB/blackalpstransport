/** La caméra de la carte : un centre et une échelle. Fonctions pures. */

/** `k` : pixels de l'écran par unité de la carte. */
export type View = { x: number; y: number; k: number };
export type Box = { x0: number; y0: number; x1: number; y1: number };
/** Place libre à l'écran, une fois retirés la liste et les bords. */
export type Room = { left: number; top: number; right: number; bottom: number; width: number; height: number };

export type Line = { points: [number, number][]; lengths: number[]; total: number };

/** Lit un tracé « Mx,yl dx,dy… » de map-data.ts ; les tronçons se suivent en une seule ligne. */
export function readLine(paths: string[]): Line {
  const points: [number, number][] = [];
  for (const path of paths) {
    const n = (path.match(/-?\d+/g) ?? []).map(Number);
    let [x, y] = n;
    points.push([x, y]);
    for (let i = 2; i + 1 < n.length; i += 2) points.push([(x += n[i]), (y += n[i + 1])]);
  }
  const lengths = [0];
  for (let i = 1; i < points.length; i++) lengths.push(lengths[i - 1] + Math.hypot(points[i][0] - points[i - 1][0], points[i][1] - points[i - 1][1]));
  return { points, lengths, total: lengths[lengths.length - 1] };
}

/** Le point de la ligne à une distance donnée de Granges. */
export function pointAt({ points, lengths, total }: Line, distance: number): [number, number] {
  const d = Math.min(total, Math.max(0, distance));
  let lo = 0;
  let hi = points.length - 1;
  while (hi - lo > 1) {
    const mid = (lo + hi) >> 1;
    if (lengths[mid] <= d) lo = mid;
    else hi = mid;
  }
  const t = (d - lengths[lo]) / (lengths[hi] - lengths[lo] || 1);
  return [points[lo][0] + (points[hi][0] - points[lo][0]) * t, points[lo][1] + (points[hi][1] - points[lo][1]) * t];
}

export function boxOf(points: [number, number][]): Box {
  const xs = points.map((p) => p[0]);
  const ys = points.map((p) => p[1]);
  return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
}

/** Du milieu de la place libre à celui de l'écran, en pixels. */
const shift = (r: Room) => ({ x: (r.right - r.left) / 2, y: (r.bottom - r.top) / 2 });

/** Cadre une boîte dans la place libre ; `most` borne l'échelle, pour garder du paysage autour d'un trajet court. */
export function frame(box: Box, room: Room, most: number): View {
  const wide = Math.max(1, room.width - room.left - room.right);
  const high = Math.max(1, room.height - room.top - room.bottom);
  const k = Math.min(wide / (box.x1 - box.x0 || 1), high / (box.y1 - box.y0 || 1), most);
  const s = shift(room);
  return { k, x: (box.x0 + box.x1) / 2 + s.x / k, y: (box.y0 + box.y1) / 2 + s.y / k };
}

/** Garde le milieu de la place libre au-dessus de la boîte : on ne se perd pas loin des routes. */
export function hold(v: View, box: Box, room: Room): View {
  const s = shift(room);
  const within = (n: number, a: number, b: number) => Math.min(b, Math.max(a, n));
  return { k: v.k, x: within(v.x - s.x / v.k, box.x0, box.x1) + s.x / v.k, y: within(v.y - s.y / v.k, box.y0, box.y1) + s.y / v.k };
}

/** Change d'échelle sans bouger le point visé : `at` est sa place sur la carte, il garde sa place à l'écran. */
export function scaled(v: View, k: number, at: { x: number; y: number }): View {
  return { k, x: at.x - ((at.x - v.x) * v.k) / k, y: at.y - ((at.y - v.y) * v.k) / k };
}

/**
 * Chemin d'une vue à l'autre : la caméra prend du recul, avance, puis redescend
 * (van Wijk et Nuij, « Smooth and efficient zooming and panning », 2003).
 */
export function flight(a: View, b: View, size: number): { length: number; at: (t: number) => View } {
  const rho = 1.25;
  const [w0, w1] = [size / a.k, size / b.k];
  const [dx, dy] = [b.x - a.x, b.y - a.y];
  const d = Math.hypot(dx, dy);
  if (d < w0 * 1e-3) {
    const length = Math.abs(Math.log(w1 / w0)) / rho;
    return { length, at: (t) => ({ x: a.x + dx * t, y: a.y + dy * t, k: a.k * (b.k / a.k) ** t }) };
  }
  const r2 = rho * rho;
  const b0 = (w1 * w1 - w0 * w0 + r2 * r2 * d * d) / (2 * w0 * r2 * d);
  const b1 = (w1 * w1 - w0 * w0 - r2 * r2 * d * d) / (2 * w1 * r2 * d);
  const r0 = Math.log(Math.sqrt(b0 * b0 + 1) - b0);
  const r1 = Math.log(Math.sqrt(b1 * b1 + 1) - b1);
  const length = (r1 - r0) / rho;
  return {
    length: Math.abs(length),
    at: (t) => {
      if (t >= 1) return b;
      const s = t * length;
      const u = (w0 / (r2 * d)) * (Math.cosh(r0) * Math.tanh(rho * s + r0) - Math.sinh(r0));
      return { x: a.x + u * dx, y: a.y + u * dy, k: (a.k * Math.cosh(rho * s + r0)) / Math.cosh(r0) };
    },
  };
}
