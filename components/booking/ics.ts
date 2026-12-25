import { matchDestination } from "@/lib/booking/time";
import { site } from "@/lib/site";
import { fromZurich } from "./dates";
import { tripRows, type Draft } from "./draft";

/** Texte d'une propriété iCalendar (RFC 5545, 3.3.11). */
const escape = (s: string) =>
  s.replace(/[\\;,]/g, "\\$&").replace(/\r?\n/g, "\\n").replace(/\p{Cc}/gu, " ");

/** Lignes de 75 octets au plus, la suite précédée d'une espace, sans couper un caractère. */
function fold(line: string): string {
  const size = (s: string) => new TextEncoder().encode(s).length;
  let out = "";
  let length = 0;
  for (const char of line) {
    const n = size(char);
    if (length + n > 75) {
      out += "\r\n ";
      length = 1;
    }
    out += char;
    length += n;
  }
  return out;
}

const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");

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
    `Demande à confirmer. Le trajet est réservé seulement quand ${site.name} vous a répondu.`,
    [...(reference ? [{ label: "Référence", value: reference }] : []), ...trip, ...schedule].map((r) => `${r.label}\u00A0: ${r.value}`).join("\n"),
    `Une question\u00A0? ${site.phone}`,
  ].join("\n\n");

  const event = (leg: "aller" | "retour", date: string, time: string, a: string, b: string): string[] => {
    const start = date && time ? fromZurich(date, time) : null;
    if (start === null) return [];
    const what = chartered ? `chauffeur depuis ${a}` : `${a} → ${b}`;
    return [
      "BEGIN:VEVENT",
      `UID:${stamp(start)}-${leg}@blackalpstransport.com`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(start + minutes * 60_000)}`,
      `SUMMARY:${escape(`À confirmer\u00A0: ${what}, ${site.name}`)}`,
      `LOCATION:${escape(a)}`,
      `DESCRIPTION:${escape(notes)}`,
      "STATUS:TENTATIVE",
      "END:VEVENT",
    ];
  };

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${site.name}//Demande de trajet//FR`,
    "CALSCALE:GREGORIAN",
    ...event("aller", d.date, d.heure, from, to),
    ...(d.type === "aller-retour" ? event("retour", d.retourDate, d.retourHeure, to, from) : []),
    "END:VCALENDAR",
  ].map(fold).join("\r\n") + "\r\n";
}
