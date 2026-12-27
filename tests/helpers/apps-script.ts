import { createHash, randomUUID } from "node:crypto";
import { readFileSync } from "node:fs";
import path from "node:path";
import vm from "node:vm";

/** Doublures minimales des services Google, juste assez pour exécuter Code.gs. */

const source = readFileSync(path.join(process.cwd(), "integrations/google-apps-script/Code.gs"), "utf8");

export type Mail = { to: string; replyTo: string; name: string; subject: string; body: string; htmlBody: string };
type EventInit = { title?: string; start: string | Date; end: string | Date; allDay?: boolean; free?: boolean };

export class FakeEvent {
  tags = new Map<string, string>();
  color = "";
  title: string;
  start: Date;
  end: Date;
  allDay: boolean;
  free: boolean;
  description = "";
  location = "";
  constructor(private calendar: FakeCalendar, init: EventInit) {
    this.title = init.title ?? "";
    this.start = new Date(init.start);
    this.end = new Date(init.end);
    this.allDay = init.allDay ?? false;
    this.free = init.free ?? false;
  }
  getStartTime = () => this.start;
  getEndTime = () => this.end;
  isAllDayEvent = () => this.allDay;
  getTransparency = () => (this.free ? "TRANSPARENT" : "OPAQUE");
  getTag = (k: string) => this.tags.get(k) ?? null;
  setTag = (k: string, v: string) => {
    if (this.calendar.failOnTag) throw new Error("setTag");
    this.tags.set(k, v);
    return this;
  };
  getTitle = () => this.title;
  setTitle = (t: string) => ((this.title = t), this);
  setDescription = (t: string) => ((this.description = t), this);
  setLocation = (t: string) => ((this.location = t), this);
  setTransparency = (t: string) => ((this.free = t === "TRANSPARENT"), this);
  setColor = (c: string) => ((this.color = c), this);
  deleteEvent = () => {
    this.calendar.events = this.calendar.events.filter((e) => e !== this);
  };
}

export class FakeCalendar {
  events: FakeEvent[] = [];
  created = 0;
  /** Le n-ième createEvent échoue */
  failOnCreate = 0;
  failOnTag = false;
  constructor(readonly name: string, readonly id = `${randomUUID()}@group.calendar.google.com`) {}
  getId = () => this.id;
  getName = () => this.name;
  /** Volontairement large : inclut les événements qui touchent la plage. */
  getEvents = (start: Date, end: Date) => this.events.filter((e) => +e.start <= +end && +e.end >= +start);
  createEvent = (title: string, start: Date, end: Date, options: { description: string; location: string }) => {
    this.created += 1;
    if (this.created === this.failOnCreate) throw new Error("Service Agenda indisponible");
    const event = new FakeEvent(this, { title, start, end });
    Object.assign(event, options);
    this.events.push(event);
    return event;
  };
  add(init: EventInit) {
    const event = new FakeEvent(this, init);
    this.events.push(event);
    return event;
  }
}

/** `now` : horloge du script, pour des essais aux dates fixes. */
export function loadScript({ now }: { now?: string } = {}) {
  const properties = new Map<string, string>();
  const cache = new Map<string, string>();
  const calendars: FakeCalendar[] = [];
  const mails: Mail[] = [];
  const logs: string[] = [];
  const state = { lockFree: true, lockHeld: false, mailFails: false, quota: 100 };
  const log = (...args: unknown[]) => void logs.push(args.join(" "));

  const context = vm.createContext({
    console: { log, warn: log, error: log },
    PropertiesService: {
      getScriptProperties: () => ({
        getProperty: (k: string) => properties.get(k) ?? null,
        setProperty: (k: string, v: string) => void properties.set(k, v),
      }),
    },
    CacheService: {
      getScriptCache: () => ({
        get: (k: string) => cache.get(k) ?? null,
        put: (k: string, v: string, seconds: number) => {
          if (k.length > 250 || seconds > 21600) throw new Error("Limite du cache dépassée");
          cache.set(k, v);
        },
      }),
    },
    CalendarApp: {
      EventColor: { ORANGE: "6", GRAY: "8", GREEN: "10" },
      EventTransparency: { TRANSPARENT: "TRANSPARENT", OPAQUE: "OPAQUE" },
      getCalendarById: (id: string) => calendars.find((c) => c.id === id) ?? null,
      getOwnedCalendarsByName: (name: string) => calendars.filter((c) => c.name === name),
      createCalendar: (name: string) => {
        const calendar = new FakeCalendar(name);
        calendars.push(calendar);
        return calendar;
      },
    },
    LockService: {
      getScriptLock: () => ({
        tryLock: () => (state.lockHeld = state.lockFree),
        releaseLock: () => void (state.lockHeld = false),
      }),
    },
    MailApp: {
      sendEmail: (mail: Mail) => {
        if (state.mailFails) throw new Error(`Quota atteint pour ${mail.to}`);
        mails.push(mail);
      },
      getRemainingDailyQuota: () => state.quota,
    },
    Session: { getEffectiveUser: () => ({ getEmail: () => "patron@gmail.com" }) },
    ContentService: {
      MimeType: { JSON: "application/json" },
      createTextOutput: (text: string) => ({ text, setMimeType: () => ({ text }) }),
    },
    Utilities: {
      DigestAlgorithm: { SHA_256: "sha256" },
      Charset: { UTF_8: "utf8" },
      getUuid: () => randomUUID(),
      computeDigest: (_: string, text: string) => [...new Int8Array(createHash("sha256").update(text, "utf8").digest())],
      formatDate: (date: Date, timeZone: string, pattern: string) => {
        if (pattern !== "u|d|M|yyyy|HH:mm") throw new Error(`Format non prévu : ${pattern}`);
        const parts = new Intl.DateTimeFormat("en-GB", {
          timeZone, hourCycle: "h23", weekday: "short", day: "numeric", month: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
        }).formatToParts(+date);
        const get = (type: string) => parts.find((p) => p.type === type)!.value;
        const day = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].indexOf(get("weekday")) + 1;
        return [day, Number(get("day")), Number(get("month")), get("year"), `${get("hour")}:${get("minute")}`].join("|");
      },
    },
  });
  if (now) vm.runInContext(`Date.now = () => ${Date.parse(now)};`, context);
  vm.runInContext(source, context, { filename: "Code.gs" });
  const script = context as unknown as {
    installer(): void;
    nouveauSecret(): void;
    doPost(e: unknown): { text: string };
    doGet(): { text: string };
  };

  return {
    script,
    properties,
    calendars,
    mails,
    logs,
    state,
    get calendar() {
      return calendars[0];
    },
    rawPost: (contents: string) => script.doPost({ postData: { contents } }).text,
    post(action: string, body: object = {}, secret: unknown = properties.get("SECRET")): Record<string, unknown> {
      return JSON.parse(script.doPost({ postData: { contents: JSON.stringify({ ...body, action, secret }) } }).text);
    },
  };
}
