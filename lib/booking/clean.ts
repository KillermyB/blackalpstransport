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
