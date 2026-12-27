import { formatTime } from "@/components/booking/dates";
import { pick, type Lang } from "@/lib/i18n";
import { whatsappHref } from "@/lib/site";

/** Ce que le client recopie de la story. */
export type OfferDraft = { route: string; day: string; time: string; people: string };

export const emptyOffer: OfferDraft = { route: "", day: "", time: "", people: "" };

const clean = (value: string) => value.replace(/\s+/g, " ").trim();

/**
 * « 18:30 », « 18h30 », « 1830 » ou « 6.30 pm » deviennent « 18 h 30 », et « 18:30 » en anglais. Des mots (« vers 6 h du matin ») restent tels quels.
 * `null` : l'heure n'existe pas (« 25:99 »).
 */
export function readTime(value: string, lang: Lang = "fr"): string | null {
  const text = clean(value);
  const twelve = /^(\d{1,2})(?:[:.](\d{2}))? ?([ap])\.?m\.?$/i.exec(text);
  if (twelve) {
    const [h, m] = [Number(twelve[1]), twelve[2] ?? "00"];
    if (h < 1 || h > 12 || Number(m) > 59) return null;
    return formatTime(`${(h % 12) + (twelve[3].toLowerCase() === "p" ? 12 : 0)}:${m}`, lang);
  }
  const figures = /^(\d{1,2})(?: ?(?:h|:|\.|heures?) ?(\d{2})?|(\d{2}))?$/i.exec(text);
  if (!figures) return text;
  const [h, m] = [Number(figures[1]), figures[2] ?? figures[3] ?? "00"];
  return h * 60 + Number(m) <= 24 * 60 && Number(m) < 60 ? formatTime(`${h}:${m}`, lang) : null;
}

/** Message WhatsApp prérempli : seules les lignes renseignées sont écrites. */
export function offerMessage(draft: OfferDraft = emptyOffer, lang: Lang = "fr") {
  const t = pick(lang);
  const lines = [
    [t("Trajet", "Route"), clean(draft.route)],
    ["Date", clean(draft.day)],
    [t("Heure de départ", "Departure time"), readTime(draft.time, lang) ?? clean(draft.time)],
    [t("Passagers", "Passengers"), clean(draft.people)],
  ].flatMap(([label, value]) => (value ? [`${label}${t("\u00A0: ", ": ")}${value}`] : []));
  if (!lines.length) return t("Bonjour, je vous écris au sujet de vos offres Last Minute vues sur Instagram.", "Hello, I am writing about your Last Minute offers on Instagram.");
  return [t("Bonjour, je souhaite réserver cette offre Last Minute, vue dans votre story Instagram.", "Hello, I would like to book this Last Minute offer from your Instagram story."), ...lines].join("\n");
}

export const offerHref = (draft?: OfferDraft, lang?: Lang) => whatsappHref(offerMessage(draft, lang));
