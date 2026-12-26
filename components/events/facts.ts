import { useSyncExternalStore } from "react";

/** La date et le nombre de personnes écrits dans l'horaire, que la fin de la page transmet aussi à la réservation. */
export type Facts = { date: string; people: string };

const none: Facts = { date: "", people: "" };
let facts = none;
const listeners = new Set<() => void>();

export function shareFacts(next: Facts) {
  if (next.date === facts.date && next.people === facts.people) return;
  facts = next;
  listeners.forEach((tell) => tell());
}

const subscribe = (tell: () => void) => {
  listeners.add(tell);
  return () => void listeners.delete(tell);
};
export const useFacts = () => useSyncExternalStore(subscribe, () => facts, () => none);
