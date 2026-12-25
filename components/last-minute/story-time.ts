const HOUR = 3_600_000;
const zone = { timeZone: "Europe/Zurich" } as const;
const clock = new Intl.DateTimeFormat("fr-CH", { ...zone, hour: "2-digit", minute: "2-digit" });
const date = new Intl.DateTimeFormat("en-CA", zone);

/** « hier », « aujourd’hui » ou « demain », sur le calendrier suisse. */
function dayWord(at: number, now: number) {
  const [a, b] = [date.format(at), date.format(now)];
  return a === b ? "aujourd’hui" : a < b ? "hier" : "demain";
}

/** Une story publiée il y a `age` heures : quand elle est parue, quand elle disparaît. Elle dure vingt-quatre heures. */
export function storyTimes(now: number, age: number) {
  const moment = (at: number) => ({ day: dayWord(at, now), time: clock.format(at) });
  return { from: moment(now - age * HOUR), until: moment(now + (24 - age) * HOUR), left: 24 - age };
}
