import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeDraft, readDraft } from "@/components/booking/draft";
import {
  nextRow, occasions, programme, PROGRAMME_MAX, MAX_ROWS, readRows, reservation, scheduleMessage, scheduleWhatsapp, shiftRows, sortRows, summary, weddingDay,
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
  assert.match(empty, /13 h 30  Hôtel → à préciser\nSprinter\n/);
  assert.doesNotMatch(empty, /Date|Personnes|minuit|\*/);
  assert.match(scheduleMessage({ ...plan, date: "2027-06-12", people: "60" }), /samedi 12 juin 2027\nPersonnes\u00A0: 60/);
});

test("un départ après minuit porte la date du lendemain, dans le message et la réservation", () => {
  const rows = [{ ...weddingDay[0], time: "22:00" }, { ...weddingDay[0], time: "00:30" }, { ...weddingDay[0], time: "01:30" }];
  const text = scheduleMessage({ ...plan, rows, date: "2027-06-12" }, "*").replace(/\u00A0/g, " ");
  assert.equal(text.match(/\*Après minuit, dimanche 13 juin 2027\*\n\n\*0 h 30\*/g)?.length, 1);
  assert.equal(query(reservation({ ...plan, rows, date: "2027-06-12" }).href).date, "2027-06-12");
  assert.equal(query(reservation({ ...plan, rows: rows.slice(1), date: "2027-12-31" }).href).date, "2028-01-01");
});

test("l'adresse WhatsApp reste courte, même avec vingt lignes pleines", () => {
  const rows = Array.from({ length: MAX_ROWS }, (_, i) => ({ ...weddingDay[0], id: `${i}` }));
  const usual = scheduleWhatsapp({ ...plan, rows, date: "2027-06-12", people: "120" });
  assert.equal(usual.tooLong, false);
  const text = "é".repeat(60);
  const full = scheduleWhatsapp({ ...plan, rows: rows.map((r) => ({ ...r, from: text, to: text, who: text })) });
  assert.ok(full.tooLong && full.href.length < 400);
});

test("le programme tient dans le champ de la réservation", () => {
  for (const o of occasions) assert.ok(!programme(o.rows).includes("…"), o.id);
  const long = programme(weddingDay.map((r) => ({ ...r, from: "Route de la Moubra 14, Crans-Montana" })));
  assert.ok(long.length <= PROGRAMME_MAX && long.endsWith("…"));
  assert.ok(programme([{ ...weddingDay[0], from: "x".repeat(200) }]).length <= PROGRAMME_MAX);
});

test("la réservation lit tout ce que l'horaire lui passe", () => {
  const { href, vehicle } = reservation({ ...plan, date: "2027-06-12", people: "60" });
  const q = query(href);
  const d = mergeDraft({ passagers: 5 }, readDraft(q, "2027-01-01"));
  assert.equal(q.depart, undefined);
  assert.equal(vehicle, "sprinter");
  assert.deepEqual([d.type, d.date, d.heure, d.passagers, d.vehicule, d.dureeHeures], ["mise-a-disposition", "2027-06-12", "13:30", 16, "sprinter", 11]);
  // Un seul véhicule est réservé : le programme ne porte que ses départs.
  assert.equal(d.arrivee, programme(weddingDay.filter((r) => r.vehicle === "sprinter")));
  const own = query(reservation({ ...plan, rows: [{ ...weddingDay[0], from: "Rue du Bourg 3, Sierre" }] }).href);
  assert.equal(own.depart, "Rue du Bourg 3, Sierre");
});

test("le véhicule de l'horaire est gardé quel que soit le nombre de personnes", () => {
  for (const vehicle of ["classe-s", "classe-v", "sprinter", "pmr"] as const)
    for (const people of ["", "1", "7", "999"]) {
      const { href } = reservation({ ...plan, people, rows: [{ ...weddingDay[0], vehicle }] });
      assert.equal(mergeDraft({}, readDraft(query(href), "2027-01-01")).vehicule, vehicle, `${vehicle} ${people}`);
    }
});

test("au-delà de 14 heures, la réservation en ligne le dit", () => {
  const rows = [{ ...weddingDay[0], time: "06:00" }, { ...weddingDay[0], time: "01:00" }];
  const r = reservation({ ...plan, rows });
  assert.ok(r.tooLong && query(r.href).dureeHeures === "14");
  assert.equal(reservation(plan).tooLong, false);
});

test("un horaire gardé mais abîmé est ignoré", () => {
  assert.equal(readRows(null), null);
  assert.equal(readRows([null, { time: "25:00", vehicle: "sprinter" }, { time: "10:00", vehicle: "bus" }]), null);
  assert.equal(readRows([{ time: "10:15", vehicle: "pmr", from: 3 }])![0].from, "");
});
