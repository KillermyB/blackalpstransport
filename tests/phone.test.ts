import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { readBoard } from "@/lib/booking/board";
import { hasEnoughDigits, international, telLink } from "@/lib/booking/phone";

describe("numéros de téléphone", () => {
  it("met au format international un numéro suisse ou avec indicatif", () => {
    for (const v of ["079 123 45 67", "079 1234567", "0791234567", "+41 079 123 45 67", "0041 079 123 45 67", "+41 79 123 45 67", "+41 (0)79 123 45 67", "0041 79 123 45 67", "079/123.45.67", "41 79 123 45 67"])
      assert.equal(international(v), "41791234567", v);
    for (const v of ["+33 6 12 34 56 78", "+33 06 12 34 56 78", "0033 (0)6 12 34 56 78"]) assert.equal(international(v), "33612345678", v);
    assert.equal(telLink("+41 079 268 02 03"), "tel:+41792680203");
    assert.equal(international("0044 7700 900123"), "447700900123");
  });

  it("ne devine pas le pays des autres : un 07 écrit par deux est sans doute français", () => {
    for (const v of ["06 12 34 56 78", "07 78 12 34 56", "07.81.23.45.67", " 07\u00A044\u00A012\u00A034\u00A056", "027 455 00 00", "07700 900123", "0475 12 34 56"]) assert.equal(international(v), null, v);
    assert.equal(telLink("06 12 34 56 78"), "tel:0612345678");
    assert.equal(telLink("079 268 02 03"), "tel:+41792680203");
  });

  it("repère un numéro tronqué, sans refuser les numéros courts d'autres pays", () => {
    for (const v of ["079 268 02", "+41 79 268 02", "+41 079 268 02 0", "+33 6 12 34 56", "0041 79 268 0", "1234567"]) assert.equal(hasEnoughDigits(v), false, v);
    for (const v of ["079 268 02 03", "+41 79 268 02 03", "+33 6 12 34 56 78", "02 511 11 11", "+352 621 123", "+47 21 00 00 00", "+1 212 555 0100"])
      assert.equal(hasEnoughDigits(v), true, v);
  });
});

it("sépare le nom du panneau du message", () => {
  assert.deepEqual(readBoard("Panneau\u00A0: M. Rey\n\nSiège enfant\nMerci"), { panneau: "M. Rey", message: "Siège enfant\nMerci" });
  assert.deepEqual(readBoard("Panneau : Rey"), { panneau: "Rey", message: "" });
  for (const message of ["", "Siège enfant", "Bonjour\nPanneau : Rey", `Panneau : ${"x".repeat(201)}`]) assert.deepEqual(readBoard(message), { panneau: "", message });
});
