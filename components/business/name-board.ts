import { whatsappHref } from "@/lib/site";

/** Le nom d'un invité, tel qu'il pourrait être écrit sur un panneau à l'arrivée. */

export const NAME_MAX = 40;
export const pickupPlaces = ["Genève Aéroport", "Sion Aéroport", "Zurich Aéroport", "Milan Malpensa", "Gare de Sion"] as const;

export const cleanName = (value: string) =>
  value.replace(/[\p{Cc}\p{Cf}«»]/gu, " ").replace(/\s+/g, " ").trim().slice(0, NAME_MAX).trim();

/** Un nom long se lit mieux sur deux lignes, coupées au blanc le plus proche du milieu. */
export function boardLines(name: string): string[] {
  const text = cleanName(name);
  if (text.length <= 16) return [text];
  const cuts = [...text.matchAll(/ /g)].map((m) => m.index);
  if (!cuts.length) return [text];
  const longest = (i: number) => Math.max(i, text.length - i - 1);
  const cut = cuts.reduce((a, b) => (longest(b) < longest(a) ? b : a));
  return [text.slice(0, cut), text.slice(cut + 1)];
}

/**
 * Le départ écrit dans la réservation. Le lieu vient en dernier : c'est le dernier nom
 * reconnu qui donne la route, et un invité peut s'appeler Montana.
 */
export const departWithBoard = (place: string, name: string) => {
  const guest = cleanName(name);
  return guest ? `Panneau «\u00A0${guest}\u00A0», ${place}` : place;
};

export function boardMessage(place: string, name: string) {
  return [
    "Bonjour, un chauffeur peut-il attendre mon invité avec un panneau à son nom\u00A0?",
    [`Nom sur le panneau\u00A0: ${cleanName(name) || "à préciser"}`, `Arrivée\u00A0: ${place}`].join("\n"),
    "Pouvez-vous me dire si c’est possible, et à quel prix\u00A0? Merci.",
  ].join("\n\n");
}

export const boardHref = (place: string, name: string) => whatsappHref(boardMessage(place, name));
