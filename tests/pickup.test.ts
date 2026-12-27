import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readDraft } from "@/components/booking/draft";
import { matchDestination } from "@/lib/booking/time";
import { clock, dayOfDeparture, margins, pickupIssue, planPickup, roadFrom, starts } from "@/lib/pickup";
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
});

describe("lieu de départ", () => {
  const start = (id: string) => starts.find((s) => s.id === id)!;
  const to = (id: string) => destinations.find((d) => d.id === id)!;
  const minutes = (from: string, airport: string) => roadFrom(start(from), to(airport)).minutes;
  const airports = ["sion-aeroport", "geneve-aeroport", "milan-malpensa", "zurich-aeroport"];

  it("laisse les durées du site intactes depuis Granges", () => {
    for (const a of airports) assert.equal(roadFrom(start("granges"), to(a)), to(a));
  });

  it("additionne les deux routes quand on repasse par Granges", () => {
    assert.equal(minutes("crans-montana", "geneve-aeroport"), 25 + 110);
    assert.equal(minutes("zermatt", "zurich-aeroport"), 70 + 180);
  });

  it("ne remonte pas jusqu'à Granges quand les routes se séparent avant", () => {
    // Verbier et Genève se rejoignent à Martigny, Zermatt et Milan à Viège.
    assert.ok(minutes("verbier", "geneve-aeroport") < 60 + 110 - 40);
    assert.ok(minutes("zermatt", "milan-malpensa") < 70 + 160 - 60);
  });

  it("donne une durée jamais plus longue que par Granges, arrondie à 5 minutes, et une route continue", () => {
    for (const s of starts)
      for (const a of airports) {
        const road = roadFrom(s, to(a));
        assert.equal(road.minutes % 5, 0);
        assert.ok(road.minutes <= (s.route?.minutes ?? 0) + to(a).minutes, `${s.name} ${a}`);
        assert.equal(road.profile[0].alt, (s.route ?? to(a)).profile.at(s.route ? -1 : 0)!.alt);
        assert.equal(road.profile[0].km, 0);
        assert.equal(road.profile.at(-1)!.km, road.km);
        for (let i = 1; i < road.profile.length; i++) assert.ok(road.profile[i].km > road.profile[i - 1].km);
      }
  });

  it("emploie des noms que la réservation reconnaît", () => {
    for (const s of starts) if (s.route) assert.equal(matchDestination("Granges", s.name)?.id, s.route.id);
  });
});

describe("jour du départ, en toutes lettres", () => {
  const text = (takeoff: string, date?: string, margin = 120) =>
    dayOfDeparture(plan(110, margin, takeoff, date), !!date).replaceAll("\u00A0", " ");

  it("dit le jour, ou la veille", () => {
    assert.equal(text("10:30"), "le jour du vol");
    assert.equal(text("10:30", "2027-01-05"), "le mardi 5 janvier");
    assert.equal(text("01:00"), "la veille du vol");
    assert.equal(text("01:00", "2027-01-05"), "la veille, lundi 4 janvier");
  });

  it("rattache une heure de la nuit à ses deux jours", () => {
    assert.equal(text("05:15"), "dans la nuit qui précède le vol");
    assert.equal(text("05:15", "2027-01-05"), "dans la nuit du lundi 4 au mardi 5 janvier");
    assert.equal(text("05:15", "2027-01-01"), "dans la nuit du jeudi 31 décembre au vendredi 1er janvier");
    assert.equal(text("08:00", "2027-01-05"), "le mardi 5 janvier");
  });

  it("dit minuit plutôt que 0 h", () => {
    assert.equal(clock("00:00"), "minuit");
    assert.equal(clock("00:15"), "0\u00A0h\u00A015");
  });
});
