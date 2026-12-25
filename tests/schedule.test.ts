import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { fromZurich, toZurich, type Range } from "@/components/booking/dates";
import { emptyDraft, patchDraft, readDraft, type Draft } from "@/components/booking/draft";
import { returnRules, outboundRules, scheduleErrors, slotStatus, snapTime } from "@/components/booking/schedule";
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

describe("heure transmise par un lien", () => {
  const rules = (busy: Range[] = [], at = now) => outboundRules(trip({}), at, busy);
  it("garde une heure libre, sinon prend la plus proche à une heure près", () => {
    assert.equal(snapTime("2027-01-20", "08:00", rules()), "08:00");
    // 9 h suisses le 10 : premier départ possible à 21 h.
    assert.equal(snapTime("2027-01-10", "20:30", rules()), "21:00");
    assert.equal(snapTime("2027-01-10", "19:45", rules()), "");
  });
  it("heure sautée au printemps, jour hors de la période", () => {
    assert.equal(snapTime("2027-03-28", "02:30", rules()), "03:30");
    assert.equal(snapTime("2027-01-09", "08:00", rules()), "");
    assert.equal(snapTime("2028-01-10", "08:00", rules()), "");
  });
});

describe("jours autour de minuit", () => {
  it("à 23 h 30, le délai de 12 heures mène au lendemain fin de matinée", () => {
    const late = outboundRules(trip({}), Date.parse("2027-01-10T22:30:00Z"), []);
    assert.equal(late.first, "2027-01-10");
    assert.equal(slotStatus(fromZurich("2027-01-11", "11:15")!, late), "soon");
    assert.equal(slotStatus(fromZurich("2027-01-11", "11:30")!, late), "free");
  });
  it("un jour devenu passé pendant que la page est ouverte est signalé sur le jour", () => {
    assert.deepEqual(Object.keys(scheduleErrors(trip({ date: "2027-01-09", heure: "08:00" }), now, [])), ["date"]);
  });
  it("retour : jour avant l’aller, puis heure avant l’arrivée", () => {
    const d = trip({ type: "aller-retour", date: "2027-01-20", heure: "08:00", retourDate: "2027-01-19", retourHeure: "18:00" });
    assert.deepEqual(Object.keys(scheduleErrors(d, now, [])), ["retourDate"]);
    assert.deepEqual(Object.keys(scheduleErrors({ ...d, retourDate: "2027-01-20", retourHeure: "09:00" }, now, [])), ["retourHeure"]);
    assert.deepEqual(scheduleErrors({ ...d, retourDate: "2027-01-20" }, now, []), {});
  });
  it("une arrivée à 23 h 50 fait commencer les retours le lendemain", () => {
    const d = trip({ date: "2027-01-20", heure: "22:00" });
    assert.equal(returnRules(d, now, [])!.first, "2027-01-21");
    assert.equal(returnRules({ ...d, heure: "21:45" }, now, [])!.first, "2027-01-20");
  });
});
