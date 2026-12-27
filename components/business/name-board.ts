import { localize, pick, type Lang } from "@/lib/i18n";
import { placeIn } from "@/lib/routes";
import { whatsappHref } from "@/lib/site";

/** Le nom d'un invité, tel qu'il pourrait être écrit sur un panneau à l'arrivée. */

export const NAME_MAX = 48;
export const pickupPlaces = ["Genève Aéroport", "Sion Aéroport", "Zurich Aéroport", "Milan Malpensa", "Gare de Sion"] as const;
/** Le nom affiché et envoyé ; la valeur gardée reste la française. */
export const pickupLabel = (place: string, lang: Lang) => placeIn(lang, place);

/** `second` : une société, ou un deuxième invité. Facultatif. */
export type Sign = { name: string; second: string };

/** Les liants arabes, persans et indiens changent la forme des lettres : ce sont les seuls invisibles gardés. */
const joiner = /[\u200c\u200d]/;

export function cleanName(value: string): string {
  const text = value
    .normalize("NFC")
    .replace(/[\p{Cf}]/gu, (c) => (joiner.test(c) ? c : ""))
    .replace(/[\p{Cc}«»\s]+/gu, " ")
    .trim();
  // Coupé en caractères entiers, jamais au milieu d'un seul.
  return /[\p{L}\p{N}]/u.test(text) ? [...text].slice(0, NAME_MAX).join("").trim() : "";
}

/** Un texte collé sur plusieurs lignes : la première est le nom, le reste va dessous. */
export function pastedLines(text: string): Sign | null {
  const [name, ...rest] = text.split(/[\r\n\t\u2028]+/).map(cleanName).filter(Boolean);
  return rest.length ? { name, second: cleanName(rest.join(" ")) } : null;
}

/** Un nom long se lit mieux sur deux lignes, coupées près du milieu : à un blanc, sinon à un trait d'union. */
export function boardLines(name: string): string[] {
  const text = cleanName(name);
  if ([...text].length <= 16) return [text];
  const cutNear = (mark: RegExp, keep: number): string[] | null => {
    const cuts = [...text.matchAll(mark)].map((m) => m.index + keep);
    if (!cuts.length) return null;
    const longest = (i: number) => Math.max(i, text.length - i);
    const cut = cuts.reduce((a, b) => (longest(b) < longest(a) ? b : a));
    return [text.slice(0, cut).trim(), text.slice(cut).trim()];
  };
  return cutNear(/ /g, 0) ?? cutNear(/-(?=.)/g, 1) ?? [text];
}

/** Où tombe un curseur du champ dans les lignes du panneau : le numéro de la ligne et la place dans celle-ci. */
export function caretOnBoard(raw: string, at: number): { line: number; at: number } {
  const text = cleanName(raw);
  const lines = boardLines(raw);
  // Le début du champ, nettoyé comme le tout ; le blanc final compte, il précède la lettre suivante.
  const typed = raw.slice(0, at).replace(/^\s+/, "").replace(/[\p{Cc}«»\s]+/gu, " ").length;
  const n = Math.min(typed, text.length);
  if (lines.length < 2 || n <= lines[0].length) return { line: 0, at: Math.min(n, lines[0].length) };
  return { line: 1, at: Math.max(0, n - (text.length - lines[1].length)) };
}
/** L'inverse : la place dans le champ d'une lettre touchée sur le panneau. */
export function caretInField(raw: string, line: number, at: number): number {
  const text = cleanName(raw);
  const lines = boardLines(raw);
  const n = line ? text.length - lines[1].length + at : at;
  return Math.min(raw.length, n + (raw.length - raw.trimStart().length));
}

/** Ce qui est écrit sur le panneau, en une ligne : la réservation le reçoit à part du lieu de départ. */
export const boardText = ({ name, second }: Sign) => [cleanName(name), cleanName(second)].filter(Boolean).join(", ");

/**
 * Adresse du panneau prêt à montrer. Le nom est après le #, une partie que le navigateur
 * n'envoie jamais au serveur : il ne reste dans aucun journal.
 */
export function signHref(origin: string, sign: Sign, lang: Lang = "fr"): string | null {
  const [name, second] = [cleanName(sign.name), cleanName(sign.second)];
  if (!name && !second) return null;
  const q = new URLSearchParams({ panneau: name || second });
  if (name && second) q.set("ligne", second);
  return `${origin}${localize(lang, "/business-et-vip")}#${q}`;
}

export function readSign(hash: string): Sign | null {
  const q = new URLSearchParams(hash.replace(/^#/, ""));
  const name = cleanName(q.get("panneau") ?? "");
  return name ? { name, second: cleanName(q.get("ligne") ?? "") } : null;
}

export function boardMessage(place: string, sign: Sign, origin: string, lang: Lang = "fr") {
  const t = pick(lang);
  const link = signHref(origin, sign, lang);
  return [
    t("Bonjour, un chauffeur peut-il attendre mon invité avec un panneau à son nom\u00A0?", "Hello, could a chauffeur wait for my guest with a name sign?"),
    [
      `${t("Nom sur le panneau\u00A0:", "Name on the sign:")} ${boardText(sign) || t("à préciser", "to be confirmed")}`,
      `${t("Lieu d’arrivée\u00A0:", "Place of arrival:")} ${pickupLabel(place, lang)}`,
      t("Jour et heure d’arrivée\u00A0: à préciser", "Day and time of arrival: to be confirmed"),
    ].join("\n"),
    link && `${t("Le panneau, prêt à afficher\u00A0:", "The sign, ready to display:")}\n${link}`,
    t("Pouvez-vous me dire si c’est possible, et à quel prix\u00A0? Merci.", "Could you tell me if this is possible, and at what price? Thank you."),
  ].filter(Boolean).join("\n\n");
}

export const boardHref = (place: string, sign: Sign, origin: string, lang?: Lang) => whatsappHref(boardMessage(place, sign, origin, lang));
