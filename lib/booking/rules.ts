import type { z } from "zod";
import { fleet } from "@/lib/fleet";
import type { Booking } from "./types";

/** Vérifie que le véhicule convient au groupe ; renvoie les champs en erreur, ou null. */
export function checkCapacity(b: Pick<Booking, "vehicule" | "passagers" | "fauteuils">): Record<string, string> | null {
  const vehicle = fleet.find((v) => v.id === b.vehicule);
  if (!vehicle) return { vehicule: "Choisissez un véhicule." };
  if (b.fauteuils > 0 && vehicle.id !== "pmr")
    return { vehicule: "Pour un fauteuil roulant, choisissez le Sprinter adapté." };
  if (b.passagers > vehicle.maxPassengers)
    return { passagers: `Ce véhicule accepte ${vehicle.maxPassengers}\u00A0passagers au maximum.` };
  // Le nombre de passagers comprend les personnes en fauteuil.
  if (b.fauteuils > b.passagers) return { passagers: "Comptez aussi les personnes en fauteuil roulant parmi les passagers." };
  return null;
}

/** Premier message de chaque champ, dans la forme attendue par le formulaire. */
export function issuesToFields(issues: readonly z.core.$ZodIssue[]): Record<string, string> {
  const fields: Record<string, string> = {};
  for (const issue of issues) {
    const key = String(issue.path[0] ?? "");
    // Les messages écrits dans les schémas sont en français ; ceux de zod par défaut ne le sont pas.
    if (key && !(key in fields)) fields[key] = /^(Invalid|Too |Unrecognized)/.test(issue.message) ? "Vérifiez ce champ." : issue.message;
  }
  return fields;
}
