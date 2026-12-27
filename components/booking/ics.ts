import { icalFile, icalStamp, icalText, icalUid } from "@/lib/booking/ical";
import { pick, type Lang } from "@/lib/i18n";
import { phoneIn, site } from "@/lib/site";
import { fromZurich } from "./dates";
import { rowLines, tripRows, type Draft } from "./draft";
import { blockedMinutes } from "./places";

/**
 * Le trajet demandé, à glisser dans l'agenda du visiteur. Rien n'est réservé :
 * le titre le dit, et l'événement est « provisoire » (TENTATIVE).
 */
export function calendarFile(d: Draft, now: number, reference?: string, lang: Lang = "fr"): string {
  const t = pick(lang);
  const from = d.depart.trim();
  const to = d.arrivee.trim();
  const chartered = d.type === "mise-a-disposition";
  /** La durée que l'agenda de l'entreprise garde. */
  const minutes = blockedMinutes(d);
  const { trip, schedule } = tripRows(d, lang);
  const notes = [
    t(`Demande à confirmer. Le trajet est réservé une fois que ${site.name} vous l’a confirmé.`, `Not confirmed yet. The ride is booked once ${site.name} has confirmed it.`),
    rowLines([...(reference ? [{ label: t("Référence", "Reference"), value: reference }] : []), ...trip, ...schedule], lang),
    `${t("Une question\u00A0?", "Any questions?")} ${phoneIn(lang)}`,
  ].join("\n\n");

  const back = d.type === "aller-retour" && d.retourDate && d.retourHeure ? fromZurich(d.retourDate, d.retourHeure) : null;
  const event = (leg: "aller" | "retour", date: string, time: string, a: string, b: string): string[] => {
    const start = date && time ? fromZurich(date, time) : null;
    if (start === null) return [];
    // Route inconnue : la durée par défaut ne chevauche pas le retour demandé.
    const end = Math.min(start + minutes * 60_000, back !== null && back > start ? back : Infinity);
    const what = chartered ? t(`chauffeur depuis ${a}`, `chauffeur from ${a}`) : `${a} → ${b}`;
    return [
      "BEGIN:VEVENT",
      `UID:${icalUid(start, leg, d.vehicule ?? "trajet")}`,
      `DTSTAMP:${icalStamp(now)}`,
      `DTSTART:${icalStamp(start)}`,
      `DTEND:${icalStamp(end)}`,
      `SUMMARY:${icalText(`${t("À confirmer\u00A0:", "To be confirmed:")} ${what}, ${site.name}`)}`,
      `LOCATION:${icalText(a)}`,
      `DESCRIPTION:${icalText(notes)}`,
      "STATUS:TENTATIVE",
      "END:VEVENT",
    ];
  };

  return icalFile([
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${site.name}//${t("Demande de trajet//FR", "Ride request//EN")}`,
    "CALSCALE:GREGORIAN",
    ...event("aller", d.date, d.heure, from, to),
    ...(d.type === "aller-retour" ? event("retour", d.retourDate, d.retourHeure, to, from) : []),
    "END:VCALENDAR",
  ]);
}
