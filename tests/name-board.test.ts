import assert from "node:assert/strict";
import { test } from "node:test";
import { showsTransportNumber } from "@/components/booking/draft";
import { knownRoute } from "@/components/booking/places";
import { boardLines, boardMessage, cleanName, departWithBoard, NAME_MAX, pickupPlaces } from "@/components/business/name-board";

test("le nom est nettoyé et borné", () => {
  assert.equal(cleanName("  «Anna \n Rey»\u200b "), "Anna Rey");
  assert.ok(cleanName("a".repeat(90)).length <= NAME_MAX);
  assert.equal(cleanName(" \t"), "");
});

test("un nom long se coupe près du milieu", () => {
  assert.deepEqual(boardLines("Anna Rey"), ["Anna Rey"]);
  assert.deepEqual(boardLines("Monsieur Jean-Pierre Constantin"), ["Monsieur Jean-Pierre", "Constantin"]);
  assert.deepEqual(boardLines("Donaudampfschifffahrt"), ["Donaudampfschifffahrt"]);
});

test("le nom de l'invité ne change pas la route reconnue", () => {
  for (const place of pickupPlaces)
    for (const name of ["Anna Rey", "Mme Montana", "Zurich Assurances"]) {
      const depart = departWithBoard(place, name);
      assert.equal(knownRoute(depart, "Granges"), knownRoute(place, "Granges"), depart);
      assert.ok(showsTransportNumber({ depart, arrivee: "" }), depart);
    }
  assert.equal(departWithBoard("Gare de Sion", " "), "Gare de Sion");
});

test("sans nom, le message le dit", () => {
  assert.match(boardMessage("Sion Aéroport", ""), /à préciser/);
  assert.match(boardMessage("Sion Aéroport", "Anna Rey"), /Anna Rey\nArrivée\u00A0: Sion Aéroport/);
});
