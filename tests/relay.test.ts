import assert from "node:assert/strict";
import { test } from "node:test";
import { father, FIRST, LAST, lightAt, relayText, summit } from "@/components/story/relay-path";

test("la lumière part du sommet du père et arrive au plus haut", () => {
  for (const [year, peak] of [[FIRST, father], [LAST, summit]] as const) {
    const light = lightAt(year);
    assert.ok(Math.hypot(light.x - peak.x, light.y - peak.y) < 0.001);
  }
  // Ces deux points sont recopiés dans relay.css pour l'état de départ et l'état sans JavaScript.
  assert.deepEqual([father, summit], [{ x: 155.9, y: 47.4 }, { x: 500.8, y: 0 }]);
});

test("elle reste entre 2014 et 2026", () => {
  assert.equal(lightAt(2000).done, 0);
  assert.equal(lightAt(2040).done, 1);
});

test("l'année lue change de main en 2026 seulement", () => {
  assert.match(relayText(2014), /^2014, mon père se met à son compte/);
  assert.match(relayText(2025.9), /^2025, mon père/);
  assert.match(relayText(2026), /^2026, je reprends/);
});
