/** Numéros de téléphone : une seule lecture pour les formulaires, les e-mails et la page de réponse. */

/** « +41 (0)79 » : le zéro entre parenthèses ne se compose pas après l'indicatif. */
const compact = (phone: string) => phone.replace(/\(0\)/g, "").replace(/[^\d+]/g, "");

/**
 * Numéro international sans le « + », ou null quand le pays ne se devine pas.
 * Un numéro qui commence par 0 n'est suisse à coup sûr que s'il ressemble à un
 * mobile suisse : « 06 12 34 56 78 » lu comme suisse sonnerait chez un inconnu.
 */
export function international(phone: string): string | null {
  const s = compact(phone);
  const digits = s.replace(/\D/g, "");
  if (s.startsWith("+")) return digits;
  if (digits.startsWith("00")) return digits.slice(2);
  if (/^417[4-9]\d{7}$/.test(digits)) return digits;
  return /^07[4-9]\d{7}$/.test(digits) ? `41${digits.slice(1)}` : null;
}

/** Sans indicatif sûr, le numéro est composé tel que le client l'a écrit. */
export function telLink(phone: string): string {
  const number = international(phone);
  return `tel:${number ? `+${number}` : phone.replace(/\D/g, "")}`;
}

/** Repère un numéro tronqué : un fixe belge compte 9 chiffres, un numéro suisse ou français 10. */
export function hasEnoughDigits(phone: string): boolean {
  const s = compact(phone);
  const digits = s.replace(/\D/g, "").replace(/^00/, "");
  if (/^(?:\+|00)/.test(s)) return digits.length >= (/^(?:41|33)/.test(digits) ? 11 : 8);
  return digits.length >= (/^07[4-9]/.test(digits) ? 10 : /^0/.test(digits) ? 9 : 8);
}
