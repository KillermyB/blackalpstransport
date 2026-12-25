import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyContact, emptyDraft, firstError, patchDraft, readDraft, schemaErrors, showsTransportNumber } from "@/components/booking/draft";

describe("véhicule proposé", () => {
  it("suit la taille du groupe tant que le visiteur n’a rien choisi", () => {
    const at = (passagers: number, fauteuils = 0) => patchDraft(patchDraft(emptyDraft, { passagers }), { fauteuils }).vehicule;
    assert.deepEqual([at(1), at(7), at(8), at(16), at(3, 1)], ["classe-v", "classe-v", "sprinter", "sprinter", "pmr"]);
    assert.equal(at(9, 1), null);
  });
  it("garde le choix du visiteur s’il convient, sinon propose de nouveau", () => {
    const s = patchDraft(emptyDraft, { vehicule: "classe-s" });
    assert.equal(patchDraft(s, { passagers: 3 }).vehicule, "classe-s");
    const big = patchDraft(s, { passagers: 5 });
    assert.deepEqual([big.vehicule, big.choisi], ["classe-v", false]);
    assert.equal(patchDraft(big, { passagers: 12 }).vehicule, "sprinter");
  });
  it("relit un brouillon sans prendre la proposition pour un choix", () => {
    const again = patchDraft(emptyDraft, readDraft({ ...emptyDraft }, "2027-01-10"));
    assert.equal(again.choisi, false);
    assert.equal(patchDraft(emptyDraft, readDraft({ vehicule: "classe-s" }, "2027-01-10")).choisi, true);
  });
});

it("guide vers le premier champ manquant, dans l’ordre de la page", () => {
  assert.equal(firstError(schemaErrors(emptyDraft, emptyContact)), "depart");
  const trip = { ...emptyDraft, depart: "Granges", arrivee: "Verbier" };
  assert.equal(firstError(schemaErrors(trip, emptyContact)), "date");
  assert.equal(firstError(schemaErrors({ ...trip, date: "2027-01-14", heure: "08:00" }, emptyContact)), "nom");
});

it("demande le numéro de vol pour Malpensa", () => {
  assert.equal(showsTransportNumber({ depart: "Milan Malpensa", arrivee: "Verbier" }), true);
});
