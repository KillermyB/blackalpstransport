import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fromZurich, toZurich, type Range } from "@/components/booking/dates";
import { emptyDraft, patchDraft, readDraft, type Draft } from "@/components/booking/draft";
import { returnRules, outboundRules, scheduleErrors, slotStatus } from "@/components/booking/schedule";
import { planTrip } from "@/lib/booking/time";

const now = Date.parse("2027-01-10T08:00:00Z");
const trip = (over: Partial<Draft>): Draft => ({ ...emptyDraft, vehicule: "classe-v", depart: "Granges", arrivee: "Genève", ...over });

describe("brouillon", () => {
  it("une adresse sans paramètre n'efface pas les fauteuils roulants du brouillon", () => {
    const stored = readDraft({ ...emptyDraft, passagers: 3, fauteuils: 2, vehicule: "pmr" }, "2027-01-10");
    const initial = readDraft({}, "2027-01-10");
    assert.deepEqual(initial, {});
    assert.equal(patchDraft(emptyDraft, { ...stored, ...initial }).fauteuils, 2);
  });

  it("un lien vers le véhicule adapté compte un fauteuil", () => {
    assert.equal(readDraft({ vehicule: "pmr" }, "2027-01-10").fauteuils, 1);
    assert.equal(readDraft({ vehicule: "pmr", fauteuils: 0 }, "2027-01-10").fauteuils, 0);
  });
});

describe("le formulaire et le serveur bloquent les mêmes heures", () => {
  const cases: [string, Partial<Draft>][] = [
    ["aller simple", { date: "2027-01-20", heure: "08:00" }],
    ["vers Granges", { depart: "Genève", arrivee: "Granges", date: "2027-01-20", heure: "08:00" }],
    ["route inconnue", { arrivee: "Trifouilly", date: "2027-01-20", heure: "08:00" }],
    ["mise à disposition", { type: "mise-a-disposition", arrivee: "", dureeHeures: 14, date: "2027-01-20", heure: "20:00" }],
    ["aller-retour, passage à l'heure d'été", { type: "aller-retour", date: "2027-03-27", heure: "23:00", retourDate: "2027-03-28", retourHeure: "03:00" }],
    ["aller-retour, passage à l'heure d'hiver", { type: "aller-retour", date: "2027-10-30", heure: "23:30", retourDate: "2027-10-31", retourHeure: "02:30" }],
  ];
  for (const [name, over] of cases)
    it(name, () => {
      const d = trip(over);
      const plan = planTrip(d, new Date(now));
      assert.ok(plan.ok);
      for (const leg of plan.legs) {
        const from = +leg.start - leg.before * 60_000;
        const to = +leg.end + leg.after * 60_000;
        const status = (busy: Range) => slotStatus(+leg.start, leg.sens === "aller" ? outboundRules(d, now, [busy]) : returnRules(d, now, [busy])!);
        assert.equal(status({ start: from - 60_000, end: from }), "free");
        assert.equal(status({ start: from, end: from + 60_000 }), "busy");
        assert.equal(status({ start: to - 60_000, end: to }), "busy");
        assert.equal(status({ start: to, end: to + 60_000 }), "free");
      }
      assert.deepEqual(scheduleErrors(d, now, []), {});
    });

  it("premier et dernier jour, délai minimal à la minute", () => {
    const d = trip({});
    const rules = outboundRules(d, now, []);
    assert.equal(slotStatus(now + 12 * 3_600_000 - 1, rules), "soon");
    assert.equal(slotStatus(now + 12 * 3_600_000, rules), "free");
    assert.equal(rules.first, toZurich(now).date);
    assert.equal(planTrip({ ...d, date: rules.last, heure: "23:45" }, new Date(now)).ok, true);
    assert.equal(fromZurich("2027-03-28", "02:30"), null, "heure sautée, jamais proposée");
  });
});
