/**
 * Un numéro ou une adresse copiés depuis les contacts arrivent parfois avec des
 * caractères invisibles, des espaces ou des traits d'union insécables.
 */
export const cleanPasted = (s: string): string =>
  s
    .replace(/\p{Cf}/gu, "")
    .replace(/[\u2010-\u2015\u2212\uFE58\uFE63\uFF0D]/g, "-")
    .replace(/\s/g, " ")
    .trim();

/** Un emoji coupé en deux par une limite de longueur laisse une moitié illisible, que WhatsApp et les e-mails refusent. */
export const wholeCharacters = (s: string): string => s.replace(/\p{Cs}/gu, "");

/** Forme de comparaison d'un lieu : sans accents, sans casse, sans ponctuation. */
export const normalize = (s: string): string =>
  s.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
