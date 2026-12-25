import { bookingConfig } from "@/lib/booking/config";
import { addDays, daySlots, fromZurich, maxDate, overlaps, toZurich, type LocalDate, type Range, type Slot } from "./dates";
import type { Draft, Errors } from "./draft";
import { emptyRun, matchDestination } from "@/lib/booking/time";
import { blockedMinutes } from "./places";

/** free : libre ; soon : délai trop court ; before : avant la fin de l'aller ; busy : véhicule déjà pris */
export type SlotStatus = "free" | "soon" | "before" | "busy";
export type DayStatus = "free" | "soon" | "full" | "out";

export type Rules = {
  now: number;
  /** Premier et dernier jour proposés */
  first: LocalDate;
  last: LocalDate;
  /** Instant avant lequel un retour n'a pas de sens */
  notBefore: number;
  minutes: number;
  /** Trajets à vide avant et après la course, en minutes */
  before: number;
  after: number;
  busy: readonly Range[];
};

export function slotStatus(ms: number, r: Rules): SlotStatus {
  if (ms < r.now + bookingConfig.minNoticeHours * 3_600_000) return "soon";
  if (ms < r.notBefore) return "before";
  return overlaps(ms - r.before * 60_000, ms + (r.minutes + r.after) * 60_000, r.busy) ? "busy" : "free";
}

export const slotsOf = (date: LocalDate, r: Rules): (Slot & { status: SlotStatus })[] =>
  daySlots(date, bookingConfig.stepMinutes).map((s) => ({ ...s, status: slotStatus(s.ms, r) }));

export function dayStatus(date: LocalDate, r: Rules): DayStatus {
  if (date < r.first || date > r.last) return "out";
  const slots = slotsOf(date, r);
  if (slots.some((s) => s.status === "free")) return "free";
  return slots.some((s) => s.status === "busy") ? "full" : "soon";
}

const NEAR = 60 * 60_000;

/** Heure venue d'un lien : l'heure libre la plus proche ce jour-là, à une heure près ; sinon rien. */
export function snapTime(date: LocalDate, time: string, r: Rules): string {
  if (date < r.first || date > r.last) return "";
  const [h, m] = time.split(":").map(Number);
  // Une heure sautée au passage à l'heure d'été est comptée depuis minuit, comme si elle existait.
  const goal = fromZurich(date, time) ?? fromZurich(date, "00:00")! + (h * 60 + m) * 60_000;
  const gap = (s: Slot) => Math.abs(s.ms - goal);
  const near = slotsOf(date, r).filter((s) => s.status === "free" && gap(s) <= NEAR).sort((a, b) => gap(a) - gap(b));
  return near[0]?.time ?? "";
}

export function outboundRules(d: Draft, now: number, busy: readonly Range[]): Rules {
  const today = toZurich(now).date;
  const empty = d.type === "mise-a-disposition" ? { before: 0, after: 0 } : emptyRun(d.depart, d.arrivee);
  return { ...empty, now, busy, first: today, last: addDays(today, bookingConfig.maxDaysAhead - 1), notBefore: 0, minutes: blockedMinutes(d) };
}

/** Le retour part après l'arrivée de l'aller ; `null` tant que l'aller n'est pas choisi. */
export function returnRules(d: Draft, now: number, busy: readonly Range[]): Rules | null {
  const start = d.date && d.heure ? fromZurich(d.date, d.heure) : null;
  if (start === null) return null;
  const travel = matchDestination(d.depart, d.arrivee)?.minutes ?? bookingConfig.stepMinutes;
  const notBefore = start + travel * 60_000;
  const base = outboundRules(d, now, busy);
  // Premier jour où il reste un départ possible : une arrivée à 23 h 50 mène au lendemain.
  const step = bookingConfig.stepMinutes * 60_000;
  const first = toZurich(Math.ceil(notBefore / step) * step).date;
  return { ...base, ...emptyRun(d.arrivee, d.depart), notBefore, first: maxDate(base.first, first) };
}

function problem(date: string, time: string, rules: Rules): string | undefined {
  if (!date || !time) return undefined;
  const ms = fromZurich(date, time);
  if (ms === null) return "Cette heure n’existe pas ce jour-là (changement d’heure). Choisissez-en une autre.";
  const status = date > rules.last ? "free" : slotStatus(ms, rules);
  if (status === "soon")
    return `Ce départ est trop proche pour une demande en ligne (${bookingConfig.minNoticeHours} heures minimum). Choisissez une autre heure ou appelez-nous.`;
  if (status === "before") return "Le retour doit partir après l’arrivée de l’aller.";
  if (status === "busy") return "Ce véhicule est déjà réservé à cette heure. Choisissez une autre heure ou un autre véhicule.";
  return undefined;
}

/** Conflits d'horaire, recalculés à chaque changement (véhicule, date, agenda). */
export function scheduleErrors(d: Draft, now: number, busy: readonly Range[]): Errors {
  const errors: Errors = {};
  const outbound = outboundRules(d, now, busy);
  // La page est restée ouverte après minuit.
  if (d.date && d.date < outbound.first) return { date: "Ce jour est passé. Choisissez-en un autre." };
  const out = problem(d.date, d.heure, outbound);
  if (out) errors.heure = out;
  const rules = d.type === "aller-retour" ? returnRules(d, now, busy) : null;
  if (rules && d.retourDate && d.retourDate < rules.first)
    return { ...errors, retourDate: "Ce jour est avant la fin de l’aller. Choisissez un autre jour." };
  const back = rules && problem(d.retourDate, d.retourHeure, rules);
  if (back) errors.retourHeure = back;
  return errors;
}
