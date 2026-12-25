/** Géométrie de la crête du logo quand un point la parcourt. Aucun accès au navigateur ici. */

export type Point = { x: number; y: number };

/** Hauteur gagnée par un sommet quand le point est dessus, et portée de cet effet, en unités du logo. */
const LIFT = 30;
const REACH = 92;

/** Sommets d'un tracé fait de droites, « M0 115L86 70… ». */
export const pointsOf = (path: string): Point[] =>
  path
    .slice(1)
    .split("L")
    .map((pair) => pair.split(" ").map(Number))
    .map(([x, y]) => ({ x, y }));

export const toPath = (points: Point[]) => `M${points.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join("L")}`;

/** Les sommets proches du point se lèvent, les creux presque pas, les deux bouts jamais. */
export function raise(points: Point[], at: number, amount: number): Point[] {
  const floor = Math.max(...points.map((p) => p.y));
  return points.map((p, i) => {
    if (i === 0 || i === points.length - 1) return p;
    const height = 0.12 + 0.88 * ((floor - p.y) / floor);
    return { x: p.x, y: p.y - LIFT * amount * height * Math.exp(-(((p.x - at) / REACH) ** 2)) };
  });
}

export function yAt(points: Point[], x: number): number {
  const i = points.findIndex((p) => p.x >= x);
  if (i < 0) return points[points.length - 1].y;
  if (i === 0) return points[0].y;
  const [a, b] = [points[i - 1], points[i]];
  return a.y + ((b.y - a.y) * (x - a.x)) / (b.x - a.x);
}

/** La partie de la crête déjà parcourue. */
export const litPath = (points: Point[], x: number) => toPath([...points.filter((p) => p.x < x), { x, y: yAt(points, x) }]);
