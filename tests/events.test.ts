import assert from "node:assert/strict";
import { test } from "node:test";
import { readDraft } from "@/components/booking/draft";
import {
  nextRow, occasions, programme, PROGRAMME_MAX, readRows, reservationHref, scheduleMessage, shiftRows, sortRows, summary, weddingDay,
} from "@/components/events/schedule";

const plan = { occasion: "mariage" as const, rows: weddingDay, date: "", people: "" };
const query = (href: string) => Object.fromEntries(new URL(href, "https://x.ch").searchParams);

test("un retour après minuit reste à la fin de la soirée", () => {
  const rows = sortRows([{ ...weddingDay[0], time: "00:30" }, { ...weddingDay[1], time: "14:00" }]);
  assert.deepEqual(rows.map((r) => r.time), ["14:00", "00:30"]);
  for (const o of occasions) assert.deepEqual(sortRows(o.rows), o.rows, o.id);
});

test("décaler la journée passe minuit sans changer l'ordre, et s'arrête à l'aube", () => {
  const late = [{ ...weddingDay[0], time: "23:45" }];
  assert.equal(shiftRows(late, 15)![0].time, "00:00");
  assert.equal(shiftRows([{ ...weddingDay[0], time: "04:45" }], 15), null);
  assert.equal(shiftRows([{ ...weddingDay[0], time: "05:00" }], -15), null);
  assert.equal(shiftRows(weddingDay, 15)![0].time, "13:45");
});

test("le départ ajouté repart du dernier lieu et reste dans la même journée", () => {
  const row = nextRow(weddingDay, "x");
  assert.deepEqual([row.time, row.from, row.to], ["00:00", "Hôtel", ""]);
  assert.equal(nextRow([{ ...weddingDay[0], time: "04:30" }], "x").time, "04:45");
});

test("résumé au singulier et au pluriel", () => {
  assert.equal(summary(weddingDay).replace(/\u00A0/g, " "), "5 départs, 3 véhicules, de 13 h 30 à 23 h");
  assert.equal(summary(weddingDay.slice(0, 1)).replace(/\u00A0/g, " "), "1 départ, 1 véhicule, à 13 h 30");
});

test("le message ne porte que ce qui est rempli", () => {
  const empty = scheduleMessage({ ...plan, rows: [{ ...weddingDay[0], to: " ", who: "" }] }).replace(/\u00A0/g, " ");
  assert.match(empty, /13 h 30, Sprinter : Hôtel → à préciser\n/);
  assert.doesNotMatch(empty, /Date|Personnes/);
  assert.match(scheduleMessage({ ...plan, date: "2027-06-12", people: "60" }), /samedi 12 juin 2027\nPersonnes\u00A0: 60/);
});

test("le programme tient dans le champ de la réservation", () => {
  for (const o of occasions) assert.ok(!programme(o.rows).includes("…"), o.id);
  const long = programme(weddingDay.map((r) => ({ ...r, from: "Route de la Moubra 14, Crans-Montana" })));
  assert.ok(long.length <= PROGRAMME_MAX && long.endsWith("…"));
  assert.ok(programme([{ ...weddingDay[0], from: "x".repeat(200) }]).length <= PROGRAMME_MAX);
});

test("la réservation lit tout ce que l'horaire lui passe", () => {
  const q = query(reservationHref({ ...plan, date: "2027-06-12", people: "60" }));
  const d = readDraft(q, "2027-01-01");
  assert.equal(q.depart, undefined);
  assert.deepEqual([d.type, d.date, d.heure, d.passagers, d.vehicule], ["mise-a-disposition", "2027-06-12", "13:30", 16, "sprinter"]);
  assert.equal(d.arrivee, programme(weddingDay));
  const own = query(reservationHref({ ...plan, rows: [{ ...weddingDay[0], from: "Rue du Bourg 3, Sierre" }] }));
  assert.equal(own.depart, "Rue du Bourg 3, Sierre");
});

test("un horaire gardé mais abîmé est ignoré", () => {
  assert.equal(readRows(null), null);
  assert.equal(readRows([null, { time: "25:00", vehicle: "sprinter" }, { time: "10:00", vehicle: "bus" }]), null);
  assert.equal(readRows([{ time: "10:15", vehicle: "pmr", from: 3 }])![0].from, "");
});
