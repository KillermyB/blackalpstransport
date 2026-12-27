import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createReference, emptyRun, knownRoad, matchDestination, monthRange, planTrip, tripMinutes, zurichToUtc } from "@/lib/booking/time";
import { bookingConfig } from "@/lib/booking/types";
import { roadFrom, starts } from "@/lib/pickup";
import { destinations } from "@/lib/routes";

const iso = (date: string, time: string) => zurichToUtc(date, time)?.toISOString();
const geneva = destinations.find((d) => d.aliases.includes("geneve"))!;

describe("heure suisse vers UTC", () => {
  it("applique l'heure d'hiver et l'heure d'été", () => {
    assert.equal(iso("2027-01-15", "08:00"), "2027-01-15T07:00:00.000Z");
    assert.equal(iso("2027-07-15", "08:00"), "2027-07-15T06:00:00.000Z");
    assert.equal(iso("2027-01-01", "00:15"), "2026-12-31T23:15:00.000Z");
  });

  it("28 mars 2027 : passage à l'heure d'été", () => {
    assert.equal(iso("2027-03-28", "01:45"), "2027-03-28T00:45:00.000Z");
    assert.equal(iso("2027-03-28", "02:30"), "2027-03-28T01:30:00.000Z", "heure sautée, décalée à 03:30");
    assert.equal(iso("2027-03-28", "03:00"), "2027-03-28T01:00:00.000Z");
    assert.equal(iso("2027-03-28", "12:00"), "2027-03-28T10:00:00.000Z");
  });

  it("31 octobre 2027 : retour à l'heure d'hiver", () => {
    assert.equal(iso("2027-10-31", "01:59"), "2027-10-30T23:59:00.000Z");
    assert.equal(iso("2027-10-31", "02:30"), "2027-10-31T00:30:00.000Z", "heure répétée, la première");
    assert.equal(iso("2027-10-31", "03:00"), "2027-10-31T02:00:00.000Z");
  });

  it("refuse les dates et heures impossibles", () => {
    for (const [d, t] of [["2027-02-29", "10:00"], ["2027-04-31", "10:00"], ["2027-13-01", "10:00"], ["2027-01-01", "24:00"], ["demain", "10:00"]])
      assert.equal(zurichToUtc(d, t), null, `${d} ${t}`);
    assert.ok(zurichToUtc("2028-02-29", "10:00"));
  });

  it("borne les mois, y compris décembre et les changements d'heure", () => {
    const march = monthRange("2027-03")!;
    assert.equal(march.start.toISOString(), "2027-02-28T23:00:00.000Z");
    assert.equal(march.end.toISOString(), "2027-03-31T22:00:00.000Z");
    assert.equal(monthRange("2027-12")!.end.toISOString(), "2027-12-31T23:00:00.000Z");
    assert.equal(monthRange("2027-13"), null);
    assert.equal(monthRange(""), null);
  });
});

describe("durée des trajets", () => {
  it("reconnaît une destination sans tenir compte des accents ni du sens", () => {
    for (const [a, b] of [["Granges", "Genève Aéroport"], ["Sierre, gare", "GENEVE"], ["Aéroport de Genève", "Route du Canal Neuf 33, 3977 Granges"], ["sion", "gva"]])
      assert.equal(matchDestination(a, b)?.id, geneva.id, `${a} → ${b}`);
    assert.equal(tripMinutes("Granges", "Genève"), geneva.minutes);
  });

  it("compte d'une station à un aéroport comme /voyage-et-loisirs, dans les deux sens", () => {
    for (const s of starts) {
      if (!s.route) continue;
      for (const id of ["geneve-aeroport", "sion-aeroport", "milan-malpensa", "zurich-aeroport"]) {
        const airport = destinations.find((d) => d.id === id)!;
        const { km, minutes } = roadFrom(s, airport);
        for (const [from, to] of [[s.name, airport.name], [airport.name, s.name]]) {
          assert.equal(tripMinutes(from, to), minutes, `${from} → ${to}`);
          const shown = knownRoad(from, to);
          assert.deepEqual([shown?.km, shown?.minutes], [km, minutes], `${from} → ${to}`);
        }
      }
    }
  });

  it("n'annonce une distance que s'il la connaît : Sion et Sierre ne sont pas Granges", () => {
    assert.equal(knownRoad("3977 Granges", "Genève")?.km, geneva.km);
    assert.equal(knownRoad("Genève", "Granges")?.km, geneva.km);
    for (const [from, to] of [["Sion", "Genève"], ["Genève", "Sierre"], ["Sion", "Verbier"], ["Sion Aéroport", "Genève"], ["Lausanne", "Genève"], ["Zermatt", "Saas-Fee"], ["Crans", "Montana"], ["Martigny", "Genève"], ["Granges", ""], ["", "Genève"]])
      assert.equal(knownRoad(from, to), undefined, `${from} → ${to}`);
    // L'agenda, lui, garde une durée prudente.
    assert.equal(tripMinutes("Sion", "Genève"), geneva.minutes);
    assert.equal(tripMinutes("Crans", "Montana"), bookingConfig.defaultMinutes);
  });

  it("utilise la valeur par défaut quand un lieu est inconnu", () => {
    assert.equal(tripMinutes("Martigny", "Genève"), bookingConfig.defaultMinutes);
    assert.equal(tripMinutes("Granges", "Trifouilly"), bookingConfig.defaultMinutes);
    assert.equal(tripMinutes("Granges", ""), bookingConfig.defaultMinutes);
  });

  it("ne confond pas un nom de rue ou un morceau de mot avec la ville", () => {
    assert.equal(matchDestination("Avenue de Sion 4, Genève", "Lausanne"), undefined);
    assert.equal(matchDestination("Pension Edelweiss, Lausanne", "Genève"), undefined);
  });

  it("lit la ville, même quand la rue porte le nom d'une autre", () => {
    const at = (place: string) => matchDestination("Granges", place)?.name;
    assert.equal(at("Genève, rue de Lausanne 45"), "Genève Aéroport");
    assert.equal(at("Rue de Lausanne 45, 1201 Genève"), "Genève Aéroport");
    assert.equal(at("Verbier, chemin de Sion 2"), "Verbier");
    assert.equal(at("Bern Strasse 3, Visp"), undefined);
  });

  it("chaque destination du site est reconnue par son nom et ses variantes", () => {
    for (const d of destinations)
      for (const name of [d.name, ...d.aliases]) assert.equal(tripMinutes("Granges", name), d.minutes, `${d.id} : ${name}`);
  });
});

describe("plan de réservation", () => {
  const now = new Date("2027-01-10T08:00:00Z");
  const base = { type: "aller-simple" as const, depart: "Granges", arrivee: "Genève", date: "2027-01-20", heure: "08:00" };

  it("calcule l'aller, le retour et la mise à disposition", () => {
    const one = planTrip(base, now);
    assert.ok(one.ok);
    assert.equal(one.legs.length, 1);
    assert.equal(one.legs[0].end.getTime() - one.legs[0].start.getTime(), geneva.minutes * 60_000);

    const both = planTrip({ ...base, type: "aller-retour", retourDate: "2027-01-22", retourHeure: "18:00" }, now);
    assert.ok(both.ok);
    assert.deepEqual(both.legs.map((l) => [l.sens, l.depart]), [["aller", "Granges"], ["retour", "Genève"]]);

    const hire = planTrip({ ...base, type: "mise-a-disposition", arrivee: "", dureeHeures: 5 }, now);
    assert.ok(hire.ok);
    assert.equal(hire.legs[0].end.getTime() - hire.legs[0].start.getTime(), 5 * 3_600_000);
  });

  it("applique le délai minimal et l'horizon", () => {
    const soon = planTrip({ ...base, date: "2027-01-10", heure: "20:59" }, now);
    assert.equal(!soon.ok && soon.code, "too_soon");
    assert.equal(planTrip({ ...base, date: "2027-01-10", heure: "21:00" }, now).ok, true);
    const past = planTrip({ ...base, date: "2026-01-10" }, now);
    assert.equal(!past.ok && past.code, "too_soon");
    const far = planTrip({ ...base, date: "2028-01-20" }, now);
    assert.ok(!far.ok && far.code === "invalid" && far.fields.date);
  });

  it("exige un retour après l'aller", () => {
    const back = (retourDate: string, retourHeure: string, arrivee = base.arrivee) =>
      planTrip({ ...base, arrivee, type: "aller-retour", retourDate, retourHeure }, now);
    assert.equal(back("2027-01-19", "08:00").ok, false);
    assert.equal(back("2027-01-20", "08:00").ok, false);
    assert.equal(back("2027-01-20", "08:30").ok, false, "retour avant l'arrivée à Genève");
    const fromStation = (retourHeure: string) => planTrip({ ...base, depart: "Crans-Montana", type: "aller-retour", retourDate: base.date, retourHeure }, now);
    assert.deepEqual([fromStation("10:00").ok, fromStation("10:15").ok], [false, true], "2 h 15 de Crans-Montana à Genève");
    const short = back("2027-01-20", "09:00", "Restaurant du village");
    assert.ok(short.ok);
    assert.deepEqual(short.legs[0].end, short.legs[1].start, "la durée par défaut ne chevauche pas le retour");
  });
});

it("références lisibles et variées", () => {
  const refs = Array.from({ length: 500 }, createReference);
  for (const ref of refs) assert.match(ref, /^BA-[23456789ABCDEFGHJKMNPQRSTVWXYZ]{5}$/);
  assert.ok(new Set(refs).size > 495);
});

describe("trajet à vide", () => {
  it("compte le retour après la course, ou l'approche avant elle", () => {
    assert.deepEqual(emptyRun("Granges", "Genève Aéroport"), { before: 0, after: geneva.minutes });
    assert.deepEqual(emptyRun("Genève Aéroport", "Sierre"), { before: geneva.minutes, after: 0 });
    assert.deepEqual(emptyRun("Lausanne", "Trifouilly"), { before: 0, after: 0 });
    assert.deepEqual(emptyRun("Sion Aéroport", "Granges"), { before: 15, after: 0 }, "l'aéroport de Sion est à la fois proche et une destination");
    assert.deepEqual(emptyRun("Granges", "Sion Aéroport"), { before: 0, after: 15 });
    assert.deepEqual(emptyRun("Sion Aéroport", "Genève"), { before: 15, after: geneva.minutes });
    assert.deepEqual(emptyRun("Täsch", "Genève Aéroport"), { before: 70, after: geneva.minutes }, "à vide jusqu'à Täsch, puis depuis Genève");
  });
});
