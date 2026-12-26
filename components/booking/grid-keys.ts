import type { KeyboardEvent } from "react";

const freeCells = (grid: HTMLElement) => [...grid.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
const middle = (el: HTMLElement) => {
  const r = el.getBoundingClientRect();
  return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
};

/**
 * Une grille de cases ne compte que pour un arrêt de tabulation ; les flèches passent de case
 * en case, en sautant celles qui sont prises. Rend -1 ou 1 quand la flèche sort de la grille.
 */
export function moveInGrid(e: KeyboardEvent<HTMLElement>): -1 | 0 | 1 {
  if (e.altKey || e.ctrlKey || e.metaKey || !(e.target instanceof HTMLButtonElement)) return 0;
  const cells = freeCells(e.currentTarget);
  const at = cells.indexOf(e.target);
  let goal: HTMLElement | undefined;
  if (e.key === "Home") goal = cells[0];
  else if (e.key === "End") goal = cells.at(-1);
  else if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
    const step = e.key === "ArrowLeft" ? -1 : 1;
    goal = cells[at + step];
    if (!goal) { e.preventDefault(); return step; }
  } else if (e.key === "ArrowUp" || e.key === "ArrowDown") {
    // La case la plus proche dans la rangée voisine, quel que soit le nombre de colonnes à cette largeur.
    const from = middle(e.target);
    const way = e.key === "ArrowUp" ? -1 : 1;
    const rows = cells.map((el) => ({ el, ...middle(el) })).filter((c) => (c.y - from.y) * way > 4);
    const nearest = Math.min(...rows.map((c) => Math.abs(c.y - from.y)));
    goal = rows.filter((c) => Math.abs(c.y - from.y) < nearest + 4).sort((a, b) => Math.abs(a.x - from.x) - Math.abs(b.x - from.x))[0]?.el;
  } else return 0;
  e.preventDefault();
  goal?.focus({ preventScroll: true });
  goal?.scrollIntoView({ block: "nearest" });
  return 0;
}

export const focusCell = (grid: HTMLElement | null, which: "first" | "last") =>
  freeCells(grid!).at(which === "first" ? 0 : -1)?.focus({ preventScroll: true });
