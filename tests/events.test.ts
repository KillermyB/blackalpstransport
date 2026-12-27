import assert from "node:assert/strict";
import { test } from "node:test";
import {
  MAX_ROWS, nextRow, occasions, partTitle, planHref, readRows, reserveHref, scheduleMessage, scheduleWhatsapp, sortRows, weddingDay,
} from "@/components/events/schedule";

const plan = { occasion: "mariage" as const, rows: weddingDay, date: "", people: "" };
const at = (...times: string[]) => times.map((time, i) => ({ ...weddingDay[0], id: `${i}`, time }));
const plain = (s: string) => s.replace(/\u00A0/g, " ");
const queryOf = (href: string) => Object.fromEntries(new URL(href, "http://x").searchParams);

test("un retour après minuit reste à la fin, un départ avant l'aube passe devant", () => {
  assert.deepEqual(sortRows(at("24:30", "14:00", "04:30")).map((r) => r.time), ["04:30", "14:00", "24:30"]);
  for (const o of occasions) assert.deepEqual(sortRows(o.rows), o.rows, o.id);
});

test("le départ ajouté repart du dernier lieu, une heure plus tard, sans recopier pour qui", () => {
  const row = nextRow(weddingDay, "x");
  assert.deepEqual([row.time, row.from, row.to, row.who, row.vehicle], ["24:00", "Hôtel", "", "", "sprinter"]);
  assert.equal(nextRow(at("28:30"), "x").time, "28:45");
  assert.equal(nextRow(at("04:30"), "x").time, "05:30");
});

test("le message dit ce qui manque", () => {
  const empty = plain(scheduleMessage({ ...plan, rows: [{ ...weddingDay[0], to: " ", who: "" }] }));
  assert.match(empty, /Date : à préciser\nPersonnes : à préciser\n/);
  assert.match(empty, /13 h 30  Hôtel → à préciser\nSprinter\n/);
  assert.doesNotMatch(empty, /Nuit|minuit|\*/);
  assert.match(plain(scheduleMessage({ ...plan, date: "2027-06-12", people: "60" })), /Date : samedi 12 juin 2027\nPersonnes : 60\n/);
});

test("chaque nuit porte ses deux jours", () => {
  const rows = at("04:30", "08:30", "22:00", "24:30", "25:30");
  const text = plain(scheduleMessage({ ...plan, rows, date: "2027-06-12" }, "*"));
  assert.match(text, /\*Nuit de vendredi à samedi 12 juin 2027\*\n\n\*4 h 30\*/);
  assert.match(text, /\*Samedi 12 juin 2027\*\n\n\*8 h 30\*/);
  assert.equal(text.match(/\*Nuit de samedi à dimanche 13 juin 2027\*\n\n\*0 h 30\*/g)?.length, 1);
  assert.match(text, /\n\n\*1 h 30\*/);
});

test("sans date, les deux nuits se distinguent aussi", () => {
  const rows = at("00:30", "14:00", "24:30");
  assert.deepEqual(rows.map((_, i) => partTitle(rows, i, "")), ["Avant l’aube, le jour même", "Dans la journée", "Après minuit, le lendemain"]);
  assert.deepEqual(weddingDay.map((_, i) => partTitle(weddingDay, i, "2027-06-12")), [null, null, null, null]);
});

test("l'adresse WhatsApp reste courte, même avec vingt lignes pleines", () => {
  const rows = at(...Array<string>(MAX_ROWS).fill("13:30"));
  const usual = scheduleWhatsapp({ ...plan, rows, date: "2027-06-12", people: "120" });
  assert.equal(usual.tooLong, false);
  const text = "é".repeat(60);
  const full = scheduleWhatsapp({ ...plan, rows: rows.map((r) => ({ ...r, from: text, to: text, who: text })) });
  assert.ok(full.tooLong && full.href.length < 400);
});

test("la réservation reçoit ce qui est rempli, pas l'exemple", () => {
  assert.equal(planHref(plan, false), "/reservation?type=mise-a-disposition");
  assert.deepEqual(queryOf(planHref({ ...plan, date: "2027-06-12", people: "12" }, false)), {
    type: "mise-a-disposition", arrivee: "Mariage", date: "2027-06-12", passagers: "12",
  });
  const rows = [{ ...weddingDay[0], from: "Gare de Sierre" }, ...weddingDay.slice(1)];
  assert.deepEqual(queryOf(planHref({ ...plan, rows, people: "60" }, true)), {
    type: "mise-a-disposition", heure: "13:30", dureeHeures: "11", depart: "Gare de Sierre",
    arrivee: "Mariage, 4 départs de 13 h 30 à 23 h, 60 personnes", passagers: "16",
  });
});

test("un seul véhicule est transmis s'il est assez grand, et un départ de nuit change de jour", () => {
  const rows = at("24:30").map((r) => ({ ...r, vehicle: "classe-v" as const }));
  const night = queryOf(planHref({ ...plan, rows, date: "2027-06-12", people: "5" }, true));
  assert.deepEqual([night.date, night.heure, night.dureeHeures, night.vehicule], ["2027-06-13", "00:30", "2", "classe-v"]);
  assert.equal(queryOf(planHref({ ...plan, rows, people: "12" }, true)).vehicule, undefined);
  assert.deepEqual(queryOf(reserveHref({ programme: "Navette", people: "40" })), { type: "mise-a-disposition", arrivee: "Navette, 40 personnes", passagers: "16" });
});

test("un horaire gardé mais abîmé est ignoré", () => {
  assert.equal(readRows(null), null);
  assert.equal(readRows([null, { time: "29:00", vehicle: "sprinter" }, { time: "10:00", vehicle: "bus" }]), null);
  assert.equal(readRows([{ time: "10:15", vehicle: "pmr", from: 3 }])![0].from, "");
  assert.equal(readRows([{ time: "24:30", vehicle: "sprinter" }])![0].time, "24:30");
});
