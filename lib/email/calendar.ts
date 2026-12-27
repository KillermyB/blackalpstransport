import { icalFile, icalStamp, icalText, icalUid } from "@/lib/booking/ical";
import { vehicleById } from "@/lib/fleet";
import { site } from "@/lib/site";
import type { AskedTime, TripMail } from "./types";

/**
 * Le trajet confirmé, joint à l'e-mail du client. `created` est la date de la
 * demande : le fichier reste identique si la confirmation est renvoyée. `demande` :
 * les heures d'origine des trajets déplacés, qui font l'identifiant du fichier « à confirmer ».
 */
export function confirmedCalendar(t: TripMail, created: number, demande: AskedTime[] = []): string {
  const vehicle = vehicleById(t.vehicule).name;
  const events = t.trajets.flatMap((l) => {
    const start = Date.parse(l.debut);
    const asked = Date.parse(demande.find((d) => d.sens === l.sens)?.debut ?? l.debut);
    const what = t.type === "mise-a-disposition" ? `Chauffeur depuis ${l.depart}` : `${l.depart} → ${l.arrivee}`;
    const notes = [
      `Référence\u00A0: ${t.reference}`,
      `Véhicule\u00A0: ${vehicle}`,
      ...(l.arrivee ? [`Arrivée\u00A0: ${l.arrivee}`] : []),
      "L’heure de fin est une estimation.",
      `Une question\u00A0? ${site.phone}`,
    ].join("\n");
    return [
      "BEGIN:VEVENT",
      `UID:${icalUid(asked, l.sens, t.vehicule)}`,
      "SEQUENCE:1",
      `DTSTAMP:${icalStamp(created)}`,
      `DTSTART:${icalStamp(start)}`,
      `DTEND:${icalStamp(Date.parse(l.fin))}`,
      `SUMMARY:${icalText(`${what}, ${site.name}`)}`,
      `LOCATION:${icalText(l.depart)}`,
      `DESCRIPTION:${icalText(notes)}`,
      "STATUS:CONFIRMED",
      "END:VEVENT",
    ];
  });
  return icalFile([
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${site.name}//Trajet confirme//FR`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ]);
}
