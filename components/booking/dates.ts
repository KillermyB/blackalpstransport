import type { Lang } from "@/lib/i18n";

/**
 * Dates et heures de la réservation, toujours en heure suisse, quel que soit
 * le fuseau du visiteur. Fonctions pures : une date locale est "AAAA-MM-JJ",
 * une heure locale "HH:MM", un instant un nombre de millisecondes UTC.
 */
export type LocalDate = string;
export type LocalTime = string;
/** "AAAA-MM" */
export type LocalMonth = string;

const TIME_ZONE = "Europe/Zurich";
const MINUTE = 60_000;
const DAY = 86_400_000;

const zoned = new Intl.DateTimeFormat("en-GB", {
  timeZone: TIME_ZONE,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
});

const pad = (n: number) => String(n).padStart(2, "0");
const toUtcDay = (date: LocalDate) => {
  const [y, m, d] = date.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
};
const fromUtcDay = (ms: number): LocalDate => new Date(ms).toISOString().slice(0, 10);

/** Instant → date et heure suisses. */
export function toZurich(ms: number): { date: LocalDate; time: LocalTime } {
  const p = Object.fromEntries(zoned.formatToParts(ms).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

/** Écart entre l'heure suisse et UTC à cet instant (60 ou 120 minutes). */
function offsetMinutes(ms: number): number {
  const { date, time } = toZurich(ms);
  const [h, min] = time.split(":").map(Number);
  const wall = toUtcDay(date) + (h * 60 + min) * MINUTE;
  return Math.round((wall - Math.floor(ms / MINUTE) * MINUTE) / MINUTE);
}

/**
 * Date et heure suisses → instant, ou `null` si cette heure n'existe pas
 * (nuit du passage à l'heure d'été). Quand l'heure existe deux fois
 * (passage à l'heure d'hiver), la première est retenue.
 */
export function fromZurich(date: LocalDate, time: LocalTime): number | null {
  const [h, min] = time.split(":").map(Number);
  const wall = toUtcDay(date) + (h * 60 + min) * MINUTE;
  const found = [offsetMinutes(wall - DAY), offsetMinutes(wall + DAY)]
    .map((off) => ({ off, ms: wall - off * MINUTE }))
    .filter(({ off, ms }) => offsetMinutes(ms) === off)
    .map(({ ms }) => ms);
  return found.length ? Math.min(...found) : null;
}

/** Une vraie date du calendrier (refuse le 31 février). */
export function isRealDate(value: string): value is LocalDate {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const ms = toUtcDay(value);
  return Number.isFinite(ms) && fromUtcDay(ms) === value;
}

export const addDays = (date: LocalDate, days: number): LocalDate => fromUtcDay(toUtcDay(date) + days * DAY);

export const monthOf = (date: LocalDate): LocalMonth => date.slice(0, 7);

export function addMonths(month: LocalMonth, count: number): LocalMonth {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + count;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** 0 = lundi … 6 = dimanche */
export const weekday = (date: LocalDate): number => (new Date(toUtcDay(date)).getUTCDay() + 6) % 7;

export const minDate = (a: LocalDate, b: LocalDate) => (a < b ? a : b);
export const maxDate = (a: LocalDate, b: LocalDate) => (a > b ? a : b);

export type Slot = { time: LocalTime; ms: number };

const slotCache = new Map<string, Slot[]>();

/** Heures de départ d'une journée suisse ; les heures inexistantes sont omises. */
export function daySlots(date: LocalDate, stepMinutes: number): Slot[] {
  const key = `${date}/${stepMinutes}`;
  const cached = slotCache.get(key);
  if (cached) return cached;
  const start = fromZurich(date, "00:00")!;
  const regular = fromZurich(addDays(date, 1), "00:00")! - start === DAY;
  const slots: Slot[] = [];
  for (let min = 0; min < 1440; min += stepMinutes) {
    const time = `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
    const ms = regular ? start + min * MINUTE : fromZurich(date, time);
    if (ms !== null) slots.push({ time, ms });
  }
  slotCache.set(key, slots);
  return slots;
}

export type Range = { start: number; end: number };
export const overlaps = (start: number, end: number, ranges: readonly Range[]) =>
  ranges.some((r) => start < r.end && end > r.start);

const formats = (locale: string) => {
  const utc = (options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
  return {
    long: utc({ weekday: "long", day: "numeric", month: "long", year: "numeric" }),
    short: utc({ weekday: "short", day: "numeric", month: "long" }),
    month: utc({ month: "long", year: "numeric" }),
    dayMonth: utc({ day: "numeric", month: "long" }),
    dayName: utc({ weekday: "long" }),
  };
};
const byLang: Record<Lang, ReturnType<typeof formats>> = { fr: formats("fr-FR"), en: formats("en-GB") };
/** "1 mars" → "1er mars" en français ; "Friday, 1 January" → "Friday 1 January" en anglais. */
const written = (lang: Lang, s: string) => (lang === "en" ? s.replace(",", "") : s.replace(/(^|\s)1(\s)/, "$11er$2"));

/** "vendredi 1er janvier 2027", "Friday 1 January 2027" */
export const formatDate = (date: LocalDate, lang: Lang = "fr") => written(lang, byLang[lang].long.format(toUtcDay(date)));
/** "ven. 1er janvier", "Fri 1 January" */
export const formatDateShort = (date: LocalDate, lang: Lang = "fr") => written(lang, byLang[lang].short.format(toUtcDay(date)));
/** "1er janvier", "1 January" */
export const formatDayMonth = (date: LocalDate, lang: Lang = "fr") => written(lang, byLang[lang].dayMonth.format(toUtcDay(date)));
/** "janvier 2027", "January 2027" */
export const formatMonth = (month: LocalMonth, lang: Lang = "fr") => byLang[lang].month.format(toUtcDay(`${month}-01`));
/** "08:15" → "8 h 15" en français, tel quel en anglais */
export function formatTime(time: LocalTime, lang: Lang = "fr"): string {
  if (lang === "en") return time;
  const [h, m] = time.split(":");
  return `${Number(h)}\u00A0h${m === "00" ? "" : `\u00A0${m}`}`;
}
/**
 * "dans la nuit de vendredi à samedi" avant 5 h du matin, sinon rien : « samedi à 1 h »
 * se lit volontiers comme la fin de la soirée du samedi.
 */
export function nightNote(date: LocalDate, time: LocalTime, lang: Lang = "fr"): string {
  if (!date || !time || time >= "05:00") return "";
  const name = (d: LocalDate) => byLang[lang].dayName.format(toUtcDay(d));
  const [eve, day] = [name(addDays(date, -1)), name(date)];
  return lang === "en" ? `the night between ${eve} and ${day}` : `dans la nuit de ${eve} à ${day}`;
}
/** 115 → "1 h 55" */
export function formatDuration(minutes: number): string {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (!h) return `${m}\u00A0min`;
  return `${h}\u00A0h${m ? `\u00A0${pad(m)}` : ""}`;
}
