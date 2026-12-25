import assert from "node:assert/strict";
import { test } from "node:test";
import { MAX_ROWS, nextRow, occasions, readRows, scheduleMessage, scheduleWhatsapp, sortRows, weddingDay } from "@/components/events/schedule";

const plan = { occasion: "mariage" as const, rows: weddingDay, date: "", people: "" };

test("un retour après minuit reste à la fin de la soirée", () => {
  const rows = sortRows([{ ...weddingDay[0], time: "00:30" }, { ...weddingDay[1], time: "14:00" }]);
  assert.deepEqual(rows.map((r) => r.time), ["14:00", "00:30"]);
  for (const o of occasions) assert.deepEqual(sortRows(o.rows), o.rows, o.id);
});

test("le départ ajouté repart du dernier lieu et reste dans la même journée", () => {
  const row = nextRow(weddingDay, "x");
  assert.deepEqual([row.time, row.from, row.to], ["00:00", "Hôtel", ""]);
  assert.equal(nextRow([{ ...weddingDay[0], time: "04:30" }], "x").time, "04:45");
});

test("le message ne porte que ce qui est rempli", () => {
  const empty = scheduleMessage({ ...plan, rows: [{ ...weddingDay[0], to: " ", who: "" }] }).replace(/\u00A0/g, " ");
  assert.match(empty, /13 h 30  Hôtel → à préciser\nSprinter\n/);
  assert.doesNotMatch(empty, /Date|Personnes|minuit|\*/);
  assert.match(scheduleMessage({ ...plan, date: "2027-06-12", people: "60" }), /samedi 12 juin 2027\nPersonnes\u00A0: 60/);
});

test("un départ après minuit porte la date du lendemain", () => {
  const rows = [{ ...weddingDay[0], time: "22:00" }, { ...weddingDay[0], time: "00:30" }, { ...weddingDay[0], time: "01:30" }];
  const text = scheduleMessage({ ...plan, rows, date: "2027-06-12" }, "*").replace(/\u00A0/g, " ");
  assert.equal(text.match(/\*Après minuit, dimanche 13 juin 2027\*\n\n\*0 h 30\*/g)?.length, 1);
});

test("l'adresse WhatsApp reste courte, même avec vingt lignes pleines", () => {
  const rows = Array.from({ length: MAX_ROWS }, (_, i) => ({ ...weddingDay[0], id: `${i}` }));
  const usual = scheduleWhatsapp({ ...plan, rows, date: "2027-06-12", people: "120" });
  assert.equal(usual.tooLong, false);
  const text = "é".repeat(60);
  const full = scheduleWhatsapp({ ...plan, rows: rows.map((r) => ({ ...r, from: text, to: text, who: text })) });
  assert.ok(full.tooLong && full.href.length < 400);
});

test("un horaire gardé mais abîmé est ignoré", () => {
  assert.equal(readRows(null), null);
  assert.equal(readRows([null, { time: "25:00", vehicle: "sprinter" }, { time: "10:00", vehicle: "bus" }]), null);
  assert.equal(readRows([{ time: "10:15", vehicle: "pmr", from: 3 }])![0].from, "");
});
