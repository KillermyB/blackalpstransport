import { localeOf, localize, pick, type Lang } from "@/lib/i18n";
import { phoneIn, site, telHref, whatsappHref } from "@/lib/site";

/**
 * Mise en page commune des e-mails : tableaux et styles en ligne, 600 px au plus.
 * Chaque bloc porte sa version HTML et sa version texte : les deux ne peuvent pas diverger.
 */

/** Même règle que app/layout.tsx : tant que le domaine n'est pas basculé, les images sont sur l'adresse vercel.app. */
export function mailSiteUrl(): string {
  const production = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return production?.endsWith(".vercel.app") ? `https://${production}` : site.url;
}

export type Block = { html: string; text: string };

/* ---------- Texte ---------- */

/** Caractères invisibles, et marques qui inversent le sens d'écriture : inutiles ici, et bons à tromper. */
const INVISIBLE = /[\u00ad\u061c\u180e\u200b-\u200f\u202a-\u202e\u2060-\u206f\ufeff]/g;

/** Une valeur saisie, sur une seule ligne. */
export const line = (s: string) => s.replace(INVISIBLE, "").replace(/[\p{Cc}\u2028\u2029\s]+/gu, " ").trim();
/** Un texte saisi, avec ses retours à la ligne. */
export const prose = (s: string) =>
  s.replace(INVISIBLE, "").replace(/\r\n?|[\u2028\u2029]/g, "\n").replace(/(?!\n)\p{Cc}/gu, " ").replace(/\n{3,}/g, "\n\n").trim();

/**
 * Coupe les adresses web, que les messageries rendraient cliquables. Un formulaire public
 * accepte l'adresse de n'importe qui : notre e-mail ne doit pas servir à lui envoyer un lien.
 */
export const unlink = (s: string) =>
  s
    .replace(/[\u3002\uff0e\uff61]/g, ".")
    .replace(/(?:[a-z][a-z0-9+.-]*:\/\/|www\.)\S*/gi, "…")
    .replace(/\.(?=[\p{L}\p{N}_-]*\p{L})/gu, ". ")
    .replace(/(?<=\S)@(?=\S)/g, " @ ");

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");

/** « Départ : Granges », « Pick-up: Granges » */
const colon = (lang: Lang) => pick(lang)("\u00A0:", ":");

/** « e-mail » et « appelez-nous » ne se coupent pas en fin de ligne. */
const multiline = (s: string) => escapeHtml(s).replace(/\n/g, "<br>").replace(/\b(?:e-mail|appelez-nous)\b/gi, '<span style="white-space:nowrap;">$&</span>');

/* ---------- Styles ---------- */

const NEIGE = "#ffffff";
const ENCRE = "#0f0f0f";
const GRANIT = "#5c5c5c";
const TRAIT = "#d2d2d2";
const LAQUE = "#0a0a0a";
const FONT = "font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;";
const TEXT = `${FONT}font-size:17px;line-height:26px;color:${ENCRE};`;
const SMALL = `${FONT}font-size:15px;line-height:22px;color:${GRANIT};`;
/** Largeur de la première colonne : l'heure du départ, puis les libellés. */
const COL = 136;
const TABLE = 'role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0"';

/** Téléphone et mode sombre seulement ; tout le reste est en ligne. */
const css = `
:root{color-scheme:light dark;supported-color-schemes:light dark}
a[x-apple-data-detectors]{color:inherit!important;text-decoration:none!important}
@media (max-width:599px){
.pad{padding-left:20px!important;padding-right:20px!important}
.h1{font-size:32px!important;line-height:36px!important}
.h0{font-size:44px!important;line-height:48px!important}
.col{width:112px!important}
.hour{font-size:26px!important}
.place{font-size:18px!important;line-height:25px!important}
.act{display:block!important;padding-right:0!important}
.act table{width:100%!important}
.act a{display:block!important}
}
@media (prefers-color-scheme:dark){
.bg{background-color:#141414!important}
.t{color:#ffffff!important}
.m{color:#b0b0b0!important}
.r{border-color:#424242!important}
.b{background-color:#ffffff!important}
.bt{color:#0a0a0a!important}
.o{border-color:#b0b0b0!important}
}
[data-ogsc] .t{color:#ffffff!important}
[data-ogsc] .m{color:#b0b0b0!important}
[data-ogsc] .bt{color:#0a0a0a!important}
[data-ogsb] .b{background-color:#ffffff!important}
`.trim();

/* ---------- Blocs ---------- */

const row = (html: string, top: number) =>
  `<tr><td class="pad" style="padding:${top}px 32px 0 32px;">${html}</td></tr>`;

export function link(href: string, label: string, style = ""): string {
  return `<a class="t" href="${escapeHtml(href)}" style="color:${ENCRE};text-decoration:underline;${style}">${escapeHtml(label)}</a>`;
}

/** Légende sous l'image, comme sous une photo de magazine. */
export const caption = (text: string): Block => ({
  html: `<tr><td class="pad m" style="padding:8px 32px 0 32px;${SMALL}">${multiline(text)}</td></tr>`,
  text,
});

const sizes = {
  normal: { name: "h1", css: "font-size:40px;line-height:44px;letter-spacing:-1.2px;", top: 36 },
  /** Une heure, à lire de loin */
  large: { name: "h0", css: "font-size:60px;line-height:64px;letter-spacing:-2px;", top: 36 },
  compact: { name: "h2", css: "font-size:32px;line-height:36px;letter-spacing:-0.8px;", top: 20 },
};
export function title(text: string, size: keyof typeof sizes = "normal"): Block {
  const { name, css, top } = sizes[size];
  return {
    html: row(`<h1 class="${name} t" style="margin:0;${FONT}${css}font-weight:400;color:${ENCRE};">${escapeHtml(text)}</h1>`, top),
    text,
  };
}

export const paragraph = (text: string, top = 16): Block => ({
  html: row(`<p class="t" style="margin:0;${TEXT}">${multiline(text)}</p>`, top),
  text,
});
export const remark = (text: string, top = 16): Block => ({
  html: row(`<p class="m" style="margin:0;${SMALL}">${multiline(text)}</p>`, top),
  text,
});

export type Stop = {
  /** « samedi 2 janvier 2027 », précédé du sens pour un aller-retour */
  day: string;
  time: string;
  from: string;
  to: string;
  /** Sous les lieux, en petit */
  detail?: string;
};

/** Le trajet comme une ligne d'horaire : l'heure à gauche, les deux lieux à droite. */
export function timetable(stops: Stop[], top = 32, lang: Lang = "fr"): Block {
  const t = pick(lang);
  const place = "font-size:20px;line-height:28px;word-break:break-word;";
  const html = stops
    .map((s, i) => {
      const line = i ? "" : `border-top:1px solid ${ENCRE};`;
      const rule = i ? `border-top:1px solid ${TRAIT};` : line;
      const cell = `${rule}padding-top:14px;`;
      return (
        `<tr><td class="${i ? "r" : "o"} t" colspan="2" style="${cell}${FONT}font-size:17px;line-height:24px;color:${ENCRE};">${escapeHtml(s.day)}</td></tr>` +
        `<tr><td class="col hour t" width="${COL}" valign="top" style="width:${COL}px;padding:6px 0 18px 0;${FONT}font-size:32px;line-height:32px;letter-spacing:-0.8px;white-space:nowrap;color:${ENCRE};">${escapeHtml(s.time)}</td>` +
        `<td class="place t" valign="top" style="padding:6px 0 18px 0;${FONT}${place}color:${ENCRE};">${escapeHtml(s.from)}` +
        (s.to ? `<br><span class="m" style="color:${GRANIT};">${t("à", "to")}</span> ${escapeHtml(s.to)}` : "") +
        (s.detail ? `<div class="m" style="padding-top:4px;${SMALL}">${multiline(s.detail)}</div>` : "") +
        "</td></tr>"
      );
    })
    .join("");
  return {
    html: row(`<table ${TABLE}>${html}</table>`, top),
    text: stops.map((s) => [`${s.day}, ${s.time}`, `${t("Départ", "Pick-up")}${colon(lang)} ${s.from}`, s.to && `${t("Arrivée", "Destination")}${colon(lang)} ${s.to}`, s.detail].filter(Boolean).join("\n")).join("\n\n"),
  };
}

export type Detail = { label: string; value: string; /** L'essentiel, en plus grand */ big?: boolean; links?: { href: string; label: string; plain?: string }[] };

/** Libellé et valeur, alignés sur la colonne de l'horaire. Les lignes vides sont omises. `strong` : filet noir en tête ; `dense` : lignes serrées. */
export function details(list: Detail[], { top = 0, strong = false, dense = false, lang = "fr" as Lang } = {}): Block {
  const shown = list.filter((d) => d.value || d.links?.length);
  const html = shown
    .map((d, i) => {
      const dark = strong && !i;
      const cell = `border-top:1px solid ${dark ? ENCRE : TRAIT};padding:${d.big ? 12 : dense ? 7 : 10}px 0;`;
      const links = (d.links ?? []).map((l) => link(l.href, l.label, "display:inline-block;padding:10px 12px 10px 0;")).join(" ");
      return (
        `<tr><td class="col ${dark ? "o" : "r"} m" width="${COL}" valign="top" style="width:${COL}px;${cell}${FONT}font-size:16px;line-height:${d.big ? 28 : 24}px;color:${GRANIT};">${escapeHtml(d.label)}</td>` +
        `<td class="${dark ? "o" : "r"} t${d.big ? " place" : ""}" valign="top" style="${cell}${FONT}${d.big ? "font-size:20px;line-height:28px;" : "font-size:16px;line-height:24px;"}color:${ENCRE};word-break:break-word;">${multiline(d.value)}${links && `${d.value ? "<br>" : ""}${links}`}</td></tr>`
      );
    })
    .join("");
  return {
    html: row(`<table ${TABLE}>${html}<tr><td class="r" colspan="2" style="border-top:1px solid ${TRAIT};font-size:0;line-height:0;">&nbsp;</td></tr></table>`, top),
    text: shown
      .map((d) => `${d.label}${colon(lang)} ${[d.value, ...(d.links ?? []).map((l) => l.plain ?? l.label)].filter(Boolean).join("\n")}`)
      .join("\n"),
  };
}

/** Un mot de quelqu'un, entre guillemets et signé. */
export function quote(text: string, author: string, lang: Lang = "fr"): Block | null {
  const [open, close] = pick(lang)(["«\u00A0", "\u00A0»"], ["“", "”"]);
  const body = prose(text);
  if (!body) return null;
  return {
    html: row(
      `<table ${TABLE}><tr><td class="t" style="${FONT}font-size:21px;line-height:31px;color:${ENCRE};word-break:break-word;">${open}${multiline(body)}${close}</td></tr>` +
        `<tr><td class="m" style="padding-top:8px;${SMALL}">${escapeHtml(author)}</td></tr></table>`,
      28,
    ),
    text: `${open}${body}${close}\n${author}`,
  };
}

export type Action = { href: string; label: string; main?: boolean };

/** Boutons de 48 px, dessinés par la cellule : ils tiennent aussi dans Outlook. Ils passent à la ligne d'eux-mêmes si la feuille de style est retirée. */
export function actions(list: Action[], top = 28, lang: Lang = "fr"): Block {
  const cells = list
    .map((a) => {
      const pad = a.main ? "13px 24px" : "12px 23px";
      const box = a.main ? `background-color:${LAQUE};` : `border:1px solid ${GRANIT};`;
      return (
        `<div class="act" style="display:inline-block;vertical-align:top;padding:0 12px 12px 0;"><table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>` +
        `<td class="${a.main ? "b" : "o"}" align="center"${a.main ? ` bgcolor="${LAQUE}"` : ""} style="${box}border-radius:8px;mso-padding-alt:${pad};">` +
        `<a class="${a.main ? "bt" : "t"}" href="${escapeHtml(a.href)}" style="display:inline-block;padding:${pad};${FONT}font-size:17px;line-height:22px;font-weight:500;text-decoration:none;white-space:nowrap;color:${a.main ? NEIGE : ENCRE};">${escapeHtml(a.label)}</a>` +
        "</td></tr></table></div>"
      );
    })
    .join("");
  return {
    html: row(cells, top),
    text: list.map((a) => `${a.label}${colon(lang)} ${a.href.replace(/^(?:tel|mailto):/, "").replace(/\?(?:subject|text)=.*/, "")}`).join("\n"),
  };
}

/** Appeler, écrire ou répondre : le bas de chaque e-mail au client. */
export function reachUs(text: string, about: string, lang: Lang = "fr"): Block {
  const t = pick(lang);
  const phone = phoneIn(lang);
  const words = paragraph(text, 28);
  const buttons = actions([
    { href: telHref, label: `${t("Appeler le", "Call")} ${phone.replace(/ /g, "\u00A0")}`, main: true },
    { href: whatsappHref(about), label: "WhatsApp" },
  ], 18, lang);
  return {
    html: words.html + buttons.html,
    text: `${text}\n\n${t("Téléphone", "Phone")}${colon(lang)} ${phone}\nWhatsApp${colon(lang)} ${whatsappHref()}`,
  };
}

/* ---------- Page ---------- */

export type Picture = { file: string; height: number; alt: string };

const host = (url: string) => url.replace(/^https:\/\/(www\.)?/, "");

export function renderEmail(o: {
  subject: string;
  /** Ce que la boîte de réception montre après l'objet */
  preview: string;
  picture: Picture;
  blocks: (Block | null | undefined | false)[];
  /** Vers l'entreprise : pas de signature à rappeler */
  internal?: boolean;
  lang?: Lang;
}): { subject: string; html: string; text: string } {
  const blocks = o.blocks.filter((b): b is Block => !!b);
  const lang = o.lang ?? "fr";
  const phone = phoneIn(lang);
  const root = mailSiteUrl();
  /** L'accueil, dans la langue du message */
  const url = lang === "fr" ? root : `${root}${localize(lang, "/")}`;
  const address = `${site.address.street}, ${site.address.zip}\u00A0${site.address.city}`;
  const footer = o.internal
    ? `Envoyé par le site ${host(site.url)}`
    : `<span class="t" style="color:${ENCRE};">${site.legalName}</span><br>${escapeHtml(address)}<br>` +
      `${link(telHref, phone.replace(/ /g, "\u00A0"))} &nbsp; ${link(`mailto:${site.email}`, site.email)}<br>${link(url, host(site.url))}`;
  const subject = line(o.subject).slice(0, 180);
  const img = `<img class="t" src="${escapeHtml(`${root}/email/${o.picture.file}`)}" width="600" height="${o.picture.height}" alt="${escapeHtml(o.picture.alt)}" border="0" style="display:block;width:100%;max-width:600px;height:auto;${FONT}font-size:20px;line-height:28px;color:${ENCRE};">`;

  const html = `<!DOCTYPE html>
<html lang="${localeOf[lang]}" xmlns="http://www.w3.org/1999/xhtml" xmlns:o="urn:schemas-microsoft-com:office:office">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark">
<meta name="supported-color-schemes" content="light dark">
<meta name="format-detection" content="telephone=no,date=no,address=no,email=no,url=no">
<title>${escapeHtml(subject)}</title>
<!--[if mso]><xml><o:OfficeDocumentSettings><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml><![endif]-->
<style>${css}</style>
</head>
<body class="bg" style="margin:0;padding:0;width:100%;background-color:${NEIGE};-webkit-text-size-adjust:100%;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;font-size:1px;line-height:1px;color:${NEIGE};">${escapeHtml(o.preview)}${"&#847;&zwnj;&nbsp;".repeat(60)}</div>
<table class="bg" ${TABLE} bgcolor="${NEIGE}" style="background-color:${NEIGE};"><tr><td align="center">
<!--[if mso]><table role="presentation" width="600" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->
<table ${TABLE} style="max-width:600px;text-align:left;">
<tr><td class="t" style="padding:0;">${o.internal ? img : `<a class="t" href="${escapeHtml(url)}" style="color:${ENCRE};text-decoration:none;">${img}</a>`}</td></tr>
${blocks.map((b) => b.html).join("\n")}
<tr><td class="pad" style="padding:36px 32px 40px 32px;"><table ${TABLE}><tr><td class="r m" style="border-top:1px solid ${TRAIT};padding-top:16px;${SMALL}line-height:26px;">${footer}</td></tr></table></td></tr>
</table>
<!--[if mso]></td></tr></table><![endif]-->
</td></tr></table>
</body>
</html>`;

  const signature = o.internal
    ? `Envoyé par le site ${host(site.url)}`
    : `${site.legalName}\n${address}\n${phone}\n${site.email}\n${url}`;
  const text = [...blocks.map((b) => b.text), `--\n${signature}`].join("\n\n") + "\n";
  return { subject, html, text };
}
