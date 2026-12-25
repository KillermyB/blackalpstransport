import { formatTime } from "@/components/booking/dates";
import { fold } from "@/components/contact/vcard";
import type { Pickup } from "@/lib/pickup";
import { origin } from "@/lib/routes";
import { site } from "@/lib/site";

const escape = (s: string) => s.replace(/[\\;,]/g, "\\$&").replace(/\n/g, "\\n");
const stamp = (ms: number) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, "");

/**
 * L'heure de départ calculée, pour l'agenda du visiteur. C'est son pense-bête, pas une demande :
 * le texte dit que rien n'est réservé. Les instants sont en UTC, donc justes dans tous les fuseaux.
 */
export function departureFile(plan: Pickup, airport: string, now: number): string {
  const { departure, arrival, takeoff } = plan;
  const notes = [
    `Départ de ${origin.name} à ${formatTime(departure.time)}, arrivée à l’aéroport à ${formatTime(arrival.time)}, décollage à ${formatTime(takeoff.time)}.`,
    `Heure indicative, sans trafic. Aucun trajet n’est réservé\u00A0: pour demander un chauffeur, ${site.url}/reservation ou ${site.phone}.`,
  ].join("\n\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${site.name}//Heure de départ//FR`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:vol-${stamp(takeoff.ms)}-${stamp(departure.ms)}@blackalpstransport.com`,
    `DTSTAMP:${stamp(now)}`,
    `DTSTART:${stamp(departure.ms)}`,
    `DTEND:${stamp(arrival.ms)}`,
    `SUMMARY:${escape(`Partir pour ${airport}, vol de ${formatTime(takeoff.time)}`)}`,
    `LOCATION:${escape(origin.name)}`,
    `DESCRIPTION:${escape(notes)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].map((line) => `${fold(line)}\r\n`).join("");
}
