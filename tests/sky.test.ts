import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { crossing, hourText, moonAt, moonPhase, skyAt, skyTones, sunAt } from "@/lib/sky";

const MINUTE = 60_000;
const utc = (iso: string) => Date.parse(`${iso}Z`);
const near = (actual: number | null, expected: string, minutes: number) => {
  assert.ok(actual !== null);
  const gap = Math.abs(actual - utc(expected)) / MINUTE;
  assert.ok(gap <= minutes, `${new Date(actual).toISOString()} contre ${expected}, écart de ${gap.toFixed(1)} min`);
};
const plain = (s: string) => s.replace(/\u00A0/g, " ");

/** Références : éphéméride PyEphem (VSOP87, ELP), 46.26 N 7.47 E, horizon plat, pression 1010 hPa. */
describe("lever et coucher à Granges", () => {
  const days: [string, string, string, string, string][] = [
    // jour, lever et coucher du soleil, lever et coucher de la lune (UTC)
    ["2026-12-21", "07:09:34", "15:46:46", "13:02:40", "04:11:18"],
    ["2026-12-25", "07:11:19", "15:49:03", "17:31:20", "08:42:39"],
    ["2026-06-21", "03:37:51", "19:26:01", "11:08:20", "23:18:04"],
    ["2026-03-20", "05:33:09", "17:42:49", "05:53:16", "19:51:39"],
    ["2026-09-23", "05:17:50", "17:26:21", "16:06:52", "01:24:13"],
  ];
  for (const [day, sunrise, sunset, moonrise, moonset] of days) {
    it(day, () => {
      const start = utc(`${day}T00:00`);
      near(crossing(sunAt, start, "rise"), `${day}T${sunrise}`, 2);
      near(crossing(sunAt, start, "set"), `${day}T${sunset}`, 2);
      near(crossing(moonAt, start, "rise"), `${day}T${moonrise}`, 3);
      near(crossing(moonAt, start, "set"), `${day}T${moonset}`, 3);
    });
  }

  it("retrouve le même lever en remontant le temps", () => {
    near(crossing(sunAt, utc("2026-12-25T12:00"), "rise", -1), "2026-12-25T07:11:19", 2);
    near(crossing(sunAt, utc("2026-12-25T23:00"), "set", -1), "2026-12-25T15:49:03", 2);
  });
});

describe("positions", () => {
  const close = (a: number, b: number, tolerance: number) => assert.ok(Math.abs(a - b) < tolerance, `${a} contre ${b}`);
  it("soleil et lune à midi UTC", () => {
    const winter = sunAt(utc("2026-12-21T12:00"));
    close(winter.azimuth, 187.76, 0.05);
    close(winter.altitude, 19.93, 0.05);
    const summer = sunAt(utc("2026-06-21T12:00"));
    close(summer.azimuth, 196.31, 0.05);
    close(summer.altitude, 66.49, 0.05);
    const moon = moonAt(utc("2026-03-20T12:00"));
    close(moon.azimuth, 162.46, 0.2);
    close(moon.altitude, 52.52, 0.2);
  });

  it("phase de la lune et côté éclairé", () => {
    close(moonPhase(utc("2026-12-21T12:00")).lit, 0.903, 0.01);
    close(moonPhase(utc("2026-06-21T12:00")).lit, 0.458, 0.01);
    close(moonPhase(utc("2027-01-22T12:00")).lit, 1, 0.01);
    // Premier croissant le soir : éclairé vers le bas à droite, là où le soleil s'est couché.
    const { limb } = moonPhase(utc("2026-11-12T17:00"));
    assert.ok(limb > 90 && limb < 180, String(limb));
  });
});

describe("légende", () => {
  const at = (iso: string) => plain(skyAt(Date.parse(iso)).caption);
  it("dit toujours l'heure suisse et une phrase vraie", () => {
    assert.equal(at("2026-12-25T10:00:59+01:00"), "À Granges, il est 10 h 00. Le soleil se couche à 16 h 49, plus tôt derrière les montagnes.");
    assert.equal(at("2026-06-21T05:20+02:00"), "À Granges, il est 5 h 20. Le soleil se lève à 5 h 38, plus tard au-dessus des montagnes.");
    assert.equal(at("2026-12-25T17:10+01:00"), "À Granges, il est 17 h 10. Le soleil s’est couché à 16 h 49.");
    assert.equal(at("2026-12-25T18:00+01:00"), "À Granges, il est 18 h 00. La lune se lève à 18 h 31, le soleil à 8 h 12.");
    assert.equal(at("2026-12-25T22:00+01:00"), "À Granges, il est 22 h 00. La lune est éclairée à 95 %, le soleil se lève à 8 h 12.");
    assert.equal(at("2026-06-22T02:00+02:00"), "À Granges, il est 2 h 00. La lune est couchée, le soleil se lève à 5 h 38.");
  });
  it("écrit minuit et les minutes arrondies", () => {
    assert.equal(plain(hourText(Date.parse("2026-12-25T23:59:40+01:00"))), "0 h 00");
  });
});

it("chaque heure de l'année donne une image valable", () => {
  for (let ms = utc("2027-01-01T00:20"); ms < utc("2028-01-01T00:00"); ms += 7 * 60 * MINUTE) {
    const sky = skyAt(ms);
    const day = sky.body?.kind === "sun";
    assert.equal(sky.arc.length, day ? 49 : 0);
    if (day) assert.equal(sky.stars.length, 0);
    if (sky.body) {
      assert.ok(sky.body.x > 0 && sky.body.x < 100, `x ${sky.body.x}`);
      assert.ok(sky.body.y > 3 && sky.body.y < 102, `y ${sky.body.y}`);
    }
    assert.doesNotMatch(sky.caption, /NaN|undefined|null/);
    for (const tone of sky.tones) assert.match(tone, /^#[0-9a-f]{6}$/);
  }
});

it("les tons du ciel vont du noir au gris clair sans saut", () => {
  assert.deepEqual(skyTones(-40), ["#14181b", "#21272b"]);
  assert.deepEqual(skyTones(2), ["#536067", "#f4a261"]);
  assert.deepEqual(skyTones(60), skyTones(9));
});
