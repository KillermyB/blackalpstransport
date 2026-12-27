import { wholeCharacters } from "@/lib/booking/clean";
import { pick, type Lang } from "@/lib/i18n";
import { mailHref } from "@/lib/site";

export const names = ["nom", "email", "telephone", "message"] as const;
export type Name = (typeof names)[number];
export type Values = Record<Name, string>;
export type Errors = Partial<Record<Name, string>>;

/** Le message prêt à partir : le texte, puis la signature. Une ligne laissée vide ne compte pas. */
export const compose = (v: Values) =>
  wholeCharacters([v.message.trim(), [v.nom, v.telephone, v.email].map((s) => s.trim()).filter(Boolean).join("\n")].join("\n\n"));

export const mailTo = (text: string, lang: Lang = "fr") =>
  `${mailHref}?subject=${encodeURIComponent(pick(lang)("Message depuis le site", "Message from the website"))}&body=${encodeURIComponent(text.replace(/\r?\n/g, "\r\n"))}`;

/** Par WhatsApp ou par e-mail, l'expéditeur est déjà connu : le nom et le message suffisent. */
export function missing(v: Values): Errors {
  return {
    ...(v.nom.trim().length < 2 && { nom: "Indiquez votre nom." }),
    ...(v.message.trim().length < 5 && { message: "Écrivez votre message." }),
  };
}
