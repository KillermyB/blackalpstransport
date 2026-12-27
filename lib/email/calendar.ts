import { icalFile, icalStamp, icalText, icalUid } from "@/lib/booking/ical";
import { vehicleById } from "@/lib/fleet";
import { pick } from "@/lib/i18n";
import { phoneIn, site } from "@/lib/site";
import type { AskedTime, TripMail } from "./types";

/**
 * Le trajet confirmé, joint à l'e-mail du client. `created` est la date de la
 * demande : le fichier reste identique si la confirmation est renvoyée. `demande` :
 * les heures d'origine des trajets déplacés, qui font l'identifiant du fichier « à confirmer ».
 */
export function confirmedCalendar(t: TripMail, created: number, demande: AskedTime[] = []): string {
  const lang = t.langue ?? "fr";
  const say = pick(lang);
  const vehicle = vehicleById(t.vehicule, lang).name;
  const events = t.trajets.flatMap((l) => {
    const start = Date.parse(l.debut);
    const asked = Date.parse(demande.find((d) => d.sens === l.sens)?.debut ?? l.debut);
    const what = t.type === "mise-a-disposition" ? `${say("Chauffeur depuis", "Chauffeur from")} ${l.depart}` : `${l.depart} → ${l.arrivee}`;
    const notes = [
      `${say("Référence\u00A0:", "Reference:")} ${t.reference}`,
      `${say("Véhicule\u00A0:", "Vehicle:")} ${vehicle}`,
      ...(l.arrivee ? [`${say("Arrivée\u00A0:", "Destination:")} ${l.arrivee}`] : []),
      say("L’heure de fin est une estimation.", "The end time is an estimate."),
      `${say("Une question\u00A0?", "Any questions?")} ${phoneIn(lang)}`,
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
    `PRODID:-//${site.name}//${say("Trajet confirme//FR", "Ride confirmed//EN")}`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ]);
}
