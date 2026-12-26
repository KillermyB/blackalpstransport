import { icalFile, icalStamp, icalText, icalUid } from "@/lib/booking/ical";
import { matchDestination } from "@/lib/booking/time";
import { site } from "@/lib/site";
import { fromZurich } from "./dates";
import { tripRows, type Draft } from "./draft";

/** Durée notée quand la route est inconnue, en minutes. */
const UNKNOWN = 60;

/**
 * Le trajet demandé, à glisser dans l'agenda du visiteur. Rien n'est réservé :
 * le titre le dit, et l'événement est « provisoire » (TENTATIVE).
 */
export function calendarFile(d: Draft, now: number, reference?: string): string {
  const from = d.depart.trim();
  const to = d.arrivee.trim();
  const chartered = d.type === "mise-a-disposition";
  const minutes = chartered ? d.dureeHeures * 60 : (matchDestination(from, to)?.minutes ?? UNKNOWN);
  const { trip, schedule } = tripRows(d);
  const notes = [
    `Demande à confirmer. Le trajet est réservé une fois que ${site.name} vous l’a confirmé.`,
    [...(reference ? [{ label: "Référence", value: reference }] : []), ...trip, ...schedule].map((r) => `${r.label}\u00A0: ${r.value}`).join("\n"),
    `Une question\u00A0? ${site.phone}`,
  ].join("\n\n");

  const event = (leg: "aller" | "retour", date: string, time: string, a: string, b: string): string[] => {
    const start = date && time ? fromZurich(date, time) : null;
    if (start === null) return [];
    const what = chartered ? `chauffeur depuis ${a}` : `${a} → ${b}`;
    return [
      "BEGIN:VEVENT",
      `UID:${icalUid(start, leg, d.vehicule ?? "trajet")}`,
      `DTSTAMP:${icalStamp(now)}`,
      `DTSTART:${icalStamp(start)}`,
      `DTEND:${icalStamp(start + minutes * 60_000)}`,
      `SUMMARY:${icalText(`À confirmer\u00A0: ${what}, ${site.name}`)}`,
      `LOCATION:${icalText(a)}`,
      `DESCRIPTION:${icalText(notes)}`,
      "STATUS:TENTATIVE",
      "END:VEVENT",
    ];
  };

  return icalFile([
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${site.name}//Demande de trajet//FR`,
    "CALSCALE:GREGORIAN",
    ...event("aller", d.date, d.heure, from, to),
    ...(d.type === "aller-retour" ? event("retour", d.retourDate, d.retourHeure, to, from) : []),
    "END:VCALENDAR",
  ]);
}
