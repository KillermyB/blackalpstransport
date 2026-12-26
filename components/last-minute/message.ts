import { formatTime } from "@/components/booking/dates";
import { whatsappHref } from "@/lib/site";

/** Ce que le client recopie de la story. */
export type OfferDraft = { route: string; day: string; time: string; people: string };

export const emptyOffer: OfferDraft = { route: "", day: "", time: "", people: "" };

const clean = (value: string) => value.replace(/\s+/g, " ").trim();

/**
 * « 18:30 », « 18h30 » ou « 1830 » deviennent « 18 h 30 ». Des mots (« vers 6 h du matin ») restent tels quels.
 * `null` : l'heure n'existe pas (« 25:99 »).
 */
export function readTime(value: string): string | null {
  const text = clean(value);
  const figures = /^(\d{1,2})(?: ?(?:h|:|\.|heures?) ?(\d{2})?|(\d{2}))?$/i.exec(text);
  if (!figures) return text;
  const [h, m] = [Number(figures[1]), figures[2] ?? figures[3] ?? "00"];
  return h * 60 + Number(m) <= 24 * 60 && Number(m) < 60 ? formatTime(`${h}:${m}`) : null;
}

/** Message WhatsApp prérempli : seules les lignes renseignées sont écrites. */
export function offerMessage(draft: OfferDraft = emptyOffer) {
  const lines = [
    ["Trajet", clean(draft.route)],
    ["Date", clean(draft.day)],
    ["Heure de départ", readTime(draft.time) ?? clean(draft.time)],
    ["Passagers", clean(draft.people)],
  ].flatMap(([label, value]) => (value ? [`${label}\u00A0: ${value}`] : []));
  if (!lines.length) return "Bonjour, je vous écris au sujet de vos offres Last Minute vues sur Instagram.";
  return ["Bonjour, je souhaite réserver cette offre Last Minute, vue dans votre story Instagram.", ...lines].join("\n");
}

export const offerHref = (draft?: OfferDraft) => whatsappHref(offerMessage(draft));
