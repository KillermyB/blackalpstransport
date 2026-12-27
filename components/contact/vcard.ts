import { pick, type Lang } from "@/lib/i18n";
import { countryIn, site } from "@/lib/site";

const encoder = new TextEncoder();

/** Virgules, points-virgules et barres obliques inverses séparent les champs : dans une valeur, ils s'échappent. */
const text = (value: string) => value.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n");

/** Une ligne de vCard tient en 75 octets ; la suite commence par une espace. Un caractère accentué n'est jamais coupé. */
export function fold(line: string): string {
  let out = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    if (size + bytes > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += char;
    size += bytes;
  }
  return out;
}

/** Fiche de contact de l'entreprise, en vCard 3.0 : la version lue par iPhone, Android et Outlook. */
export function companyCard(logoBase64?: string, lang: Lang = "fr"): string {
  const { street, city, region, zip } = site.address;
  return [
    "BEGIN:VCARD",
    "VERSION:3.0",
    "N:;;;;",
    `FN:${text(site.name)}`,
    `ORG:${text(site.name)}`,
    "X-ABSHOWAS:COMPANY",
    `TEL;TYPE=CELL,VOICE:${site.phoneIntl}`,
    `EMAIL;TYPE=INTERNET,WORK:${site.email}`,
    `ADR;TYPE=WORK:;;${[street, city, region, zip, countryIn(lang)].map(text).join(";")}`,
    `URL:${site.url}`,
    `NOTE:${text(pick(lang)("Transport avec chauffeur en Valais.", "Chauffeur service in Valais, Switzerland."))}`,
    ...(logoBase64 ? [`PHOTO;ENCODING=b;TYPE=PNG:${logoBase64}`] : []),
    "END:VCARD",
  ].map((line) => `${fold(line)}\r\n`).join("");
}

export const cardHref = (lang: Lang) => pick(lang)("/contact/black-alps-transport.vcf", "/en/contact/black-alps-transport.vcf");
