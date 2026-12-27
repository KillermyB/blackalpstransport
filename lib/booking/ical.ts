/** Écriture de fichiers iCalendar (RFC 5545) : aides communes au formulaire et aux e-mails. */

/** Texte d'une propriété (3.3.11). */
export const icalText = (s: string) =>
  s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n").replace(/\p{Cc}/gu, " ");

export const icalStamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");

/**
 * Même identifiant dans le fichier « à confirmer » du site et dans celui de la
 * confirmation : le second remplace le premier dans l'agenda du client. Le véhicule en fait
 * partie : deux voitures demandées à la même heure restent deux rendez-vous.
 */
export const icalUid = (start: number, sens: "aller" | "retour", vehicule: string) => `${icalStamp(start)}-${sens}-${vehicule}@blackalpstransport.com`;

/** Lignes de 75 octets au plus, la suite précédée d'une espace, sans couper un caractère. */
function fold(line: string): string {
  const size = (s: string) => new TextEncoder().encode(s).length;
  let out = "";
  let length = 0;
  for (const char of line) {
    const n = size(char);
    if (length + n > 75) {
      out += "\r\n ";
      length = 1;
    }
    out += char;
    length += n;
  }
  return out;
}

export const icalFile = (lines: string[]) => lines.map(fold).join("\r\n") + "\r\n";
