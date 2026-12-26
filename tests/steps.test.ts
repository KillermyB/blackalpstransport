import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyContact, emptyDraft, schemaErrors, type Draft } from "../components/booking/draft";
import { blocking, firstStep, furthest, stepAfter, stepsOf } from "../components/booking/steps";

const trip: Draft = { ...emptyDraft, depart: "Granges", arrivee: "Verbier" };
const timed: Draft = { ...trip, date: "2027-01-14", heure: "08:00" };
const errors = (d: Draft) => schemaErrors(d, emptyContact);

describe("Réservation, une question à la fois", () => {
  it("ne demande le retour que pour un aller-retour", () => {
    assert.deepEqual(stepsOf("aller-simple"), ["trajet", "horaire", "vehicule", "contact"]);
    assert.equal(stepsOf("aller-retour")[2], "retour");
  });

  it("ouvre la première question à remplir", () => {
    const open = (d: Draft, known = false, wanted?: string) => firstStep(d.type, errors(d), known, wanted);
    assert.equal(open(emptyDraft), "trajet");
    assert.equal(open(trip), "horaire");
    // Le véhicule est supposé : on le montre avant les coordonnées.
    assert.equal(open(timed), "vehicule");
    assert.equal(open(timed, true), "contact");
    // Une adresse ne saute pas une question vide, et peut ramener en arrière.
    assert.equal(open(trip, false, "contact"), "horaire");
    assert.equal(open(timed, false, "trajet"), "trajet");
    assert.equal(open(emptyDraft, false, "n-importe-quoi"), "trajet");
  });

  it("revient là où l'on en était après une correction", () => {
    assert.equal(stepAfter("trajet", "trajet", "aller-simple", errors(timed)), "horaire");
    assert.equal(stepAfter("trajet", "contact", "aller-simple", errors(timed)), "contact");
    assert.equal(stepAfter("trajet", "contact", "aller-simple", errors(trip)), "horaire");
    const back = { ...errors({ ...timed, type: "aller-retour" }), retourDate: "Choisissez le jour du retour." };
    assert.equal(stepAfter("trajet", "contact", "aller-retour", back), "retour");
  });

  it("n'arrête que sur ce qui est déjà demandé", () => {
    assert.equal(blocking("trajet", errors(trip)), undefined);
    assert.equal(blocking("horaire", errors(trip)), "date");
    assert.equal(furthest("aller-simple", errors(timed)), "contact");
  });
});
