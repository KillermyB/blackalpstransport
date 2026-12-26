import assert from "node:assert/strict";
import { test } from "node:test";
import { FIRST, LAST, rollOf, runOf, tens, units, yearAt } from "@/components/story/relay-count";

test("le compteur part de 2014, arrive en 2026 et ne sort jamais de là", () => {
  assert.equal(yearAt(runOf(-400, 1000)), FIRST);
  assert.equal(yearAt(runOf(0, 1000)), FIRST);
  assert.equal(yearAt(runOf(1000, 1000)), LAST);
  assert.equal(yearAt(runOf(5000, 1000)), LAST);
});

test("2026 n'apparaît qu'à l'arrivée, et les années se suivent", () => {
  assert.equal(yearAt(0.999), LAST - 1);
  const seen = new Set(Array.from({ length: 1001 }, (_, i) => yearAt(i / 1000)));
  assert.deepEqual([...seen], Array.from({ length: LAST - FIRST + 1 }, (_, i) => FIRST + i));
});

test("une section sans course est déjà à l'arrivée", () => {
  assert.equal(runOf(0, 0), 1);
});

test("les rouleaux montrent bien l'année", () => {
  for (let year = FIRST; year <= LAST; year++) {
    const roll = rollOf(year);
    assert.equal(2000 + tens[roll.tens] * 10 + units[roll.units], year);
  }
});
