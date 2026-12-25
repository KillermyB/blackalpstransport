import { pointsOf, yAt, type Point } from "@/components/ui/logo-motion";
import { logoPaths } from "@/components/ui/logo";

/** Le passage de relais sur la crête du logo : le sommet du père en 2014, le plus haut en 2026. */

const ridge = pointsOf(logoPaths.small.ridge);
/** Largeur du logo, sans ses marges : l'unité de tout le dessin. */
export const LOGO_W = ridge[ridge.length - 1].x;
export const FIRST = 2014;
export const LAST = 2026;

export const summit = ridge.reduce((a, b) => (b.y < a.y ? b : a));
/** Le plus haut des sommets de gauche, avant le grand creux du milieu. */
export const father = ridge.filter((p) => p.x < LOGO_W / 3).reduce((a, b) => (b.y < a.y ? b : a));

/** Où en est la lumière sur la crête pour une année, décimales comprises. */
export function lightAt(year: number): Point & { done: number } {
  const done = Math.min(1, Math.max(0, (year - FIRST) / (LAST - FIRST)));
  const x = father.x + (summit.x - father.x) * done;
  return { x, y: yAt(ridge, x), done };
}

/** L'année lue à voix haute pendant le trajet. */
export function relayText(year: number): string {
  const y = Math.floor(year);
  if (y >= LAST) return `${LAST}, je reprends l’entreprise`;
  if (y <= FIRST) return `${FIRST}, mon père se met à son compte`;
  return `${y}, mon père dirige l’entreprise`;
}
