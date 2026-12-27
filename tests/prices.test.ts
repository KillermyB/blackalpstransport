import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { starts } from "@/lib/pickup";
import { formatPrice, home, placeIds, priceOf, prices } from "@/lib/prices";

describe("prix des trajets courants", () => {
  it("n'accepte que des lieux connus, des francs entiers et un seul prix par trajet", () => {
    const seen = new Set<string>();
    for (const { from, to, chf } of prices) {
      assert.ok(placeIds.includes(from) && placeIds.includes(to) && from !== to, `${from} – ${to}`);
      assert.ok(chf === null || (Number.isInteger(chf) && chf > 0), `${from} – ${to}`);
      const key = [from, to].sort().join();
      assert.ok(!seen.has(key), `${from} – ${to} en double`);
      seen.add(key);
    }
  });

  it("reconnaît les lieux de départ du calcul d'heure", () => {
    assert.equal(starts[0].id, home);
    for (const s of starts) assert.ok(placeIds.includes(s.id), s.id);
  });

  it("vaut dans les deux sens, et se tait sans tarif", () => {
    const list = [{ from: "verbier", to: "geneve-aeroport", chf: 1 }];
    assert.equal(priceOf("verbier", "geneve-aeroport", "fr", list), formatPrice(1));
    assert.equal(priceOf("geneve-aeroport", "verbier", "fr", list), formatPrice(1));
    assert.equal(priceOf(home, "geneve-aeroport", "fr", list), undefined);
    assert.equal(priceOf(home, "geneve-aeroport", "fr", []), undefined);
  });

  it("écrit « xxx » tant que le tarif manque", () => {
    assert.equal(formatPrice(null), "Dès\u00A0xxx\u00A0CHF");
    assert.equal(formatPrice(null, "en"), "From\u00A0CHF\u00A0xxx");
  });

  it("s'écrit à la suisse, sans coupure", () => {
    assert.equal(formatPrice(95), "Dès\u00A095\u00A0CHF");
    assert.equal(formatPrice(1250), "Dès\u00A01’250\u00A0CHF");
    assert.equal(formatPrice(1250, "en"), "From\u00A0CHF\u00A01,250");
  });
});
