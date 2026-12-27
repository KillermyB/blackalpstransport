import { pick, type Lang } from "@/lib/i18n";
import type { TripType } from "./config";

type Flights = { type: TripType; /** De l'aller, ou du seul trajet */ vol: string; volRetour?: string };

/**
 * Les numéros de vol ou de train, chacun avec son trajet : à l'aller-retour, un numéro seul ne dirait pas lequel il concerne.
 * `sens` : pour ce qui ne parle que d'un des deux trajets, comme le rappel de la veille.
 */
export function flightRows(t: Flights, sens?: "aller" | "retour", lang: Lang = "fr"): { label: string; value: string }[] {
  const say = pick(lang);
  const back = t.volRetour ?? "";
  if (t.type !== "aller-retour" || sens) return [{ label: say("Vol ou train", "Flight or train"), value: sens === "retour" ? back : t.vol }];
  return [{ label: say("Vol ou train aller", "Outward flight or train"), value: t.vol }, { label: say("Vol ou train retour", "Return flight or train"), value: back }];
}
