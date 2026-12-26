import { fieldOrder, type Draft, type Errors, type FieldName } from "./draft";

/** Une question à la fois. */
export type Step = "trajet" | "horaire" | "retour" | "vehicule" | "contact";
const order: Step[] = ["trajet", "horaire", "retour", "vehicule", "contact"];
export const rank = (s: Step) => order.indexOf(s);

export const stepsOf = (type: Draft["type"]) => order.filter((s) => s !== "retour" || type === "aller-retour");

const homes: Partial<Record<FieldName, Step>> = {
  type: "trajet", depart: "trajet", arrivee: "trajet", date: "horaire", heure: "horaire", dureeHeures: "horaire",
  retourDate: "retour", retourHeure: "retour", passagers: "vehicule", fauteuils: "vehicule", vehicule: "vehicule",
};
/** Question où se trouve un champ. */
export const stepOf = (f: FieldName): Step => homes[f] ?? "contact";

/** Premier champ à revoir jusqu'à cette question comprise. */
export const blocking = (step: Step, errors: Errors) => fieldOrder.find((f) => errors[f] && rank(stepOf(f)) <= rank(step));

/** Question la plus avancée que l'on peut ouvrir. */
export function furthest(type: Draft["type"], errors: Errors): Step {
  const bad = blocking("contact", errors);
  return bad ? stepOf(bad) : stepsOf(type).at(-1)!;
}

/**
 * Question suivante. Après un retour en arrière, on revient d'un coup là où
 * l'on en était, sauf si le changement a rendu une question incomplète.
 */
export function stepAfter(step: Step, reached: Step, type: Draft["type"], errors: Errors): Step {
  const rest = stepsOf(type).filter((s) => rank(s) > rank(step));
  const incomplete = (s: Step) => fieldOrder.some((f) => errors[f] && stepOf(f) === s);
  return rest.find((s) => rank(s) >= rank(reached) || incomplete(s)) ?? "contact";
}

/** Question d'ouverture : la première à remplir ; le véhicule est montré s'il est seulement supposé. */
export function firstStep(type: Draft["type"], errors: Errors, groupKnown: boolean, wanted?: string | null): Step {
  const limit = furthest(type, errors);
  const asked = stepsOf(type).find((s) => s === wanted);
  if (asked) return rank(asked) < rank(limit) ? asked : limit;
  return limit === "contact" && !groupKnown ? "vehicule" : limit;
}
