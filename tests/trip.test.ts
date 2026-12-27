import assert from "node:assert/strict";
import { test } from "node:test";
import { PACE, compareWithStart, kmAt, minutesAt, passage, rawMinutes, stops, tripHref } from "../components/routes/trip";
import { destinations } from "../lib/routes";

const by = (id: string) => destinations.find((d) => d.id === id)!;

test("chaque trajet a une allure par tronçon", () => {
  for (const d of destinations) assert.equal(PACE[d.id]?.length, d.profile.length - 1, d.id);
});

test("les allures donnent presque la durée annoncée, sans mise à l'échelle", () => {
  for (const d of destinations) {
    const ratio = rawMinutes(d).at(-1)! / d.minutes;
    assert.ok(ratio > 0.85 && ratio < 1.1, `${d.id} ${ratio.toFixed(2)}`);
  }
});

test("le temps part de zéro, ne recule jamais et finit sur la durée annoncée", () => {
  for (const d of destinations) {
    let previous = 0;
    for (let i = 0; i <= 500; i++) {
      const p = passage(d, (i / 500) * d.km);
      assert.ok(p.minutes >= previous, `${d.id} ${p.km} km`);
      assert.ok(p.km >= 0 && p.km <= d.km && p.alt > 0);
      previous = p.minutes;
    }
    assert.equal(passage(d, 0).minutes, 0);
    assert.equal(passage(d, 0).place, "Granges");
    assert.equal(passage(d, d.km).minutes, d.minutes);
    assert.equal(passage(d, d.km).place, d.profile.at(-1)!.label);
  }
});

test("kilomètres et minutes se répondent", () => {
  for (const d of destinations)
    for (let i = 0; i <= 20; i++) {
      const km = (i / 20) * d.km;
      assert.ok(Math.abs(kmAt(d, minutesAt(d, km)) - km) < 1e-6);
    }
});

test("un lieu nommé donne son altitude exacte", () => {
  for (const d of destinations) for (const s of stops(d)) assert.equal(passage(d, s.km).alt, s.alt, `${d.id} ${s.label}`);
});

test("les phrases se lisent", () => {
  assert.equal(passage(by("milan-malpensa"), 55).place, "Entre Brigue et le col du Simplon");
  assert.equal(passage(by("zermatt"), 48).place, "Entre Stalden et Saint-Nicolas");
  assert.equal(compareWithStart(by("zermatt"), 1442), "932\u00A0m plus haut que Granges");
  assert.equal(compareWithStart(by("lausanne"), 380), "130\u00A0m plus bas que Granges");
  assert.equal(compareWithStart(by("lausanne"), 510), "À l’altitude de Granges");
});

test("le lien de réservation porte le départ et la destination choisie", () => {
  const link = new URL(tripHref(by("geneve-aeroport")), "https://a.ch");
  assert.deepEqual([...link.searchParams], [["depart", "Granges"], ["arrivee", "Genève Aéroport"]]);
});
