/** Le compteur du relais : la part de la page déjà défilée donne l'année et la hauteur de la montagne. */

export const FIRST = 2014;
export const LAST = 2026;

/** Un temps d'arrêt sur chaque date : le compteur part après 6 % de la course et arrive à 82 %. */
const START = 0.06;
const END = 0.82;

/** De 0 (2014) à 1 (2026), selon ce qui a défilé (`scrolled`) sur ce qui peut défiler (`room`), en pixels. */
export function runOf(scrolled: number, room: number): number {
  if (room <= 0) return 1;
  return Math.min(1, Math.max(0, (scrolled / room - START) / (END - START)));
}

/** L'année entière affichée. 2026 n'apparaît qu'à l'arrivée. */
export const yearAt = (run: number) => FIRST + Math.floor(run * (LAST - FIRST) + 1e-6);

/** Les rouleaux du compteur : les dizaines, puis les unités de 4 à 6 en passant par 0. */
export const tens = [1, 2];
export const units = Array.from({ length: LAST - FIRST + 1 }, (_, i) => (FIRST + i) % 10);

/** De combien de chiffres chaque rouleau a tourné. */
export const rollOf = (year: number) => ({
  tens: Math.floor((year % 100) / 10) - tens[0],
  units: year - FIRST,
});
