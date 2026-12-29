import { wholeCharacters } from "@/lib/booking/clean";
import { pick, type Lang } from "@/lib/i18n";
import { site } from "@/lib/site";

export type Values = { note: number; avis: string; nom: string; trajet: string; email: string };
export type Name = keyof Values;
export type Errors = Partial<Record<Name, string>>;
/** Dans l'ordre de la page : la première erreur reçoit le focus. */
export const names = ["note", "avis", "nom", "trajet", "email"] as const satisfies readonly Name[];

export const outOfFive = (note: number, lang: Lang) => `${note}${pick(lang)(" sur ", " out of ")}5`;

/** L'avis prêt à partir par WhatsApp, ou par la boîte Gmail de l'entreprise. */
export function composeReview(v: Omit<Values, "email"> & { reference?: string }, lang: Lang = "fr"): string {
  const t = pick(lang);
  const about = [
    v.nom.trim(),
    v.trajet.trim() && `${t("Trajet\u00A0:", "Ride:")} ${v.trajet.trim()}`,
    v.reference && `${t("Référence\u00A0:", "Reference:")} ${v.reference}`,
  ];
  return wholeCharacters([`${t("Mon avis sur", "My review of")} ${site.name}${t("\u00A0:", ":")} ${outOfFive(v.note, lang)}`, v.avis.trim(), about.filter(Boolean).join("\n")].join("\n\n"));
}

/** Par WhatsApp, l'expéditeur est déjà connu : pas d'adresse à demander. */
export const missing = (v: Values): Errors => ({
  ...(!v.note && { note: "Choisissez une note." }),
  ...(v.avis.trim().length < 5 && { avis: "Écrivez quelques mots sur votre trajet." }),
  ...(v.nom.trim().length < 2 && { nom: "Indiquez votre nom." }),
});

/** La référence portée par le lien de l'e-mail : « /avis?trajet=BA-7K3QX ». */
export const referenceIn = (search: string): string => /^BA-[A-Z0-9]{4,10}$/.exec(new URLSearchParams(search).get("trajet") ?? "")?.[0] ?? "";
