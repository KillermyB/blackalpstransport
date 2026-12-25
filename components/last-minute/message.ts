import { whatsappHref } from "@/lib/site";

/** Ce que le client recopie de la story. */
export type OfferDraft = { route: string; day: string; time: string; people: string };

export const emptyOffer: OfferDraft = { route: "", day: "", time: "", people: "" };

/** Message WhatsApp prérempli : seules les lignes renseignées sont écrites. */
export function offerMessage(draft: OfferDraft = emptyOffer) {
  const clean = (value: string) => value.replace(/\s+/g, " ").trim();
  const lines = [
    ["Trajet", draft.route],
    ["Date", draft.day],
    ["Heure de départ", draft.time],
    ["Passagers", draft.people],
  ].flatMap(([label, value]) => (clean(value) ? [`${label}\u00A0: ${clean(value)}`] : []));
  if (!lines.length) return "Bonjour, je vous écris au sujet de vos offres Last Minute vues sur Instagram.";
  return ["Bonjour, je souhaite réserver cette offre Last Minute, vue dans votre story Instagram.", ...lines].join("\n");
}

export const offerHref = (draft?: OfferDraft) => whatsappHref(offerMessage(draft));
