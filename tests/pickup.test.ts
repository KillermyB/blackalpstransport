import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readDraft } from "@/components/booking/draft";
import { departureFile } from "@/components/travel/departure-ics";
import { margins, pickupIssue, planPickup } from "@/lib/pickup";
import { destinations } from "@/lib/routes";

const plan = (minutes: number, margin: number, takeoff: string, date?: string) => {
  const p = planPickup({ minutes, margin, takeoff, date });
  assert.ok(p);
  return p;
};

describe("heure de départ vers l'aéroport", () => {
  it("compte la route et la marge, puis arrondit au quart d'heure précédent", () => {
    const p = plan(110, 120, "10:30");
    assert.equal(p.departure.time, "06:30");
    assert.equal(p.arrival.time, "08:20");
    assert.equal(p.wait, 130);
    assert.equal(p.departure.eve, false);
  });

  it("ne réduit jamais la marge et propose toujours une heure du formulaire", () => {
    for (const d of destinations)
      for (const margin of margins)
        for (let m = 0; m < 1440; m += 5) {
          const takeoff = `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
          const p = plan(d.minutes, margin, takeoff, "2027-01-20");
          assert.ok(p.wait >= margin && p.wait < margin + 15);
          assert.match(p.departure.time, /:(00|15|30|45)$/);
        }
  });

  it("part la veille pour un vol très matinal, et change de mois ou d'année", () => {
    const p = plan(180, 180, "05:45", "2027-01-01");
    assert.deepEqual([p.departure.date, p.departure.time, p.departure.eve], ["2026-12-31", "23:45", true]);
    assert.deepEqual([p.arrival.date, p.arrival.time, p.arrival.eve], ["2027-01-01", "02:45", false]);
    assert.equal(plan(180, 180, "05:45").departure.eve, true);
  });

  it("minuit pile n'est pas la veille", () => {
    const p = plan(180, 180, "06:00", "2027-01-20");
    assert.deepEqual([p.departure.date, p.departure.time, p.departure.eve], ["2027-01-20", "00:00", false]);
    assert.equal(plan(110, 120, "00:00", "2027-01-20").departure.date, "2027-01-19");
  });

  it("perd une heure la nuit du passage à l'heure d'été", () => {
    const p = plan(110, 120, "06:00", "2027-03-28");
    assert.deepEqual([p.departure.date, p.departure.time], ["2027-03-28", "01:00"]);
    assert.equal(p.arrival.time, "03:50");
    assert.equal(p.wait, 130);
    // 2 h 30 n'existe pas cette nuit-là.
    assert.equal(plan(110, 120, "02:30", "2027-03-28").takeoff.time, "03:30");
  });

  it("gagne une heure la nuit du passage à l'heure d'hiver", () => {
    const p = plan(110, 120, "06:00", "2027-10-31");
    assert.deepEqual([p.departure.date, p.departure.time], ["2027-10-31", "02:00"]);
    assert.equal(p.wait, 130);
  });

  it("refuse une heure ou une date incomplète", () => {
    for (const takeoff of ["", "9:30", "24:00", "10:60"]) assert.equal(planPickup({ minutes: 110, margin: 120, takeoff }), null);
  });

  it("signale une date passée, trop proche ou trop lointaine", () => {
    const now = Date.parse("2027-01-20T08:00:00Z");
    const issue = (date: string) => pickupIssue(plan(110, 120, "18:00", date).departure, now);
    assert.equal(issue("2027-01-19"), "past");
    assert.equal(issue("2027-01-20"), "soon");
    assert.equal(issue("2027-01-21"), null);
    assert.equal(issue("2028-01-19"), null);
    assert.equal(issue("2028-01-20"), "far");
  });

  it("le lien prérempli est accepté par la réservation", () => {
    const { departure } = plan(110, 120, "04:20", "2027-02-01");
    const draft = readDraft({ arrivee: "Genève Aéroport", date: departure.date, heure: departure.time }, "2027-01-20");
    assert.deepEqual([draft.date, draft.heure], ["2027-02-01", "00:30"]);
  });

  it("met le départ dans l'agenda, en temps universel, sans promettre de réservation", () => {
    const unfold = (p: ReturnType<typeof plan>) => departureFile(p, "Genève Aéroport", Date.parse("2027-01-02T08:00:00Z")).replace(/\r\n /g, "");
    const winter = unfold(plan(110, 120, "04:20", "2027-02-02"));
    assert.match(winter, /DTSTART:20270201T233000Z\r\nDTEND:20270202T012000Z/);
    assert.match(winter, /SUMMARY:Partir pour Genève Aéroport\\, vol de 4\u00A0h\u00A020/);
    assert.match(winter, /Aucun trajet n’est réservé/);
    // La nuit du passage à l'heure d'été : 1 h en hiver, arrivée à 3 h 50 en été.
    assert.match(unfold(plan(110, 120, "06:00", "2027-03-28")), /DTSTART:20270328T000000Z\r\nDTEND:20270328T015000Z/);
    for (const line of departureFile(plan(110, 120, "10:30", "2027-02-02"), "Genève Aéroport", 0).split("\r\n"))
      assert.ok(new TextEncoder().encode(line).length <= 75);
  });
});
