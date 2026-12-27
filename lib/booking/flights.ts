import type { TripType } from "./config";

type Flights = { type: TripType; /** De l'aller, ou du seul trajet */ vol: string; volRetour?: string };

/**
 * Les numéros de vol ou de train, chacun avec son trajet : à l'aller-retour, un numéro seul ne dirait pas lequel il concerne.
 * `sens` : pour ce qui ne parle que d'un des deux trajets, comme le rappel de la veille.
 */
export function flightRows(t: Flights, sens?: "aller" | "retour"): { label: string; value: string }[] {
  const back = t.volRetour ?? "";
  if (t.type !== "aller-retour" || sens) return [{ label: "Vol ou train", value: sens === "retour" ? back : t.vol }];
  return [{ label: "Vol ou train aller", value: t.vol }, { label: "Vol ou train retour", value: back }];
}
