import assert from "node:assert/strict";
import { test } from "node:test";
import { fleet, shortName } from "../lib/fleet";

test("le nom court laisse tomber la marque et ne se coupe pas", () => {
  assert.deepEqual(fleet.map((v) => shortName(v.id)), ["Classe\u00A0S", "Classe\u00A0V", "Sprinter", "Sprinter adapté"]);
});
