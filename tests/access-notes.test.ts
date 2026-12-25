import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chairWeight, chairWidth, hasAnswers, noAnswers, noteLines, notesHref, notesMailHref, notesMessage, readAnswers, type Answers } from "@/components/access/notes";

const plain = (s: string) => s.replace(/\u00A0/g, " ");
const full: Answers = {
  trajet: "de Granges à Sion, mardi à 14 h", fauteuil: "electrique", largeur: "68", poids: "150", place: "fauteuil",
  accompagnant: "une", acces: ["marches", "ascenseur"], adresse: "2e étage",
};

describe("notes pour le chauffeur", () => {
  it("lit la largeur comme on l'écrit", () => {
    for (const v of ["65", "65cm", " 65 cm ", "65,0 cm"]) assert.equal(plain(chairWidth(v)), "65 cm de large");
    assert.equal(plain(chairWidth("65.5")), "65,5 cm de large");
    assert.equal(chairWidth("environ 70"), "largeur environ 70");
    assert.equal(chairWidth("  "), "");
  });

  it("ne note le poids que pour un fauteuil électrique", () => {
    for (const v of ["150", "150kg", "150 kilos"]) assert.equal(plain(chairWeight(v)), "150 kg");
    assert.equal(chairWeight("150 cm"), "poids 150 cm");
    assert.equal(chairWeight("environ 90 kg"), "poids environ 90 kg");
    assert.equal(plain(noteLines({ ...full, fauteuil: "manuel" })[0].value), "manuel, 68 cm de large");
  });

  it("prépare le même message par e-mail", () => {
    const url = new URL(notesMailHref(full));
    assert.equal(url.pathname, "info@blackalpstransport.com");
    assert.equal(url.searchParams.get("body")!.replace(/\r\n/g, "\n"), notesMessage(full));
  });

  it("écrit les réponses, et seulement elles", () => {
    assert.deepEqual(plain(notesMessage(full)).split("\n\n")[1].split("\n"), [
      "Fauteuil : électrique, 68 cm de large, 150 kg",
      "En route : reste dans le fauteuil",
      "Accompagnant : une personne",
      "Accès : des marches, un ascenseur, 2e étage",
      "Trajet : de Granges à Sion, mardi à 14 h",
    ]);
    const one = plain(notesMessage({ ...noAnswers, accompagnant: "non" })).split("\n\n")[1];
    assert.equal(one, "Accompagnant : aucun");
  });

  it("oublie la largeur et le transfert pour une personne qui marche", () => {
    const lines = noteLines({ ...full, fauteuil: "sans" });
    assert.deepEqual(lines.map((l) => l.label), ["Fauteuil", "Accompagnant", "Accès", "Trajet"]);
    assert.equal(lines[0].value, "aucun");
  });

  it("donne les questions à compléter quand rien n'est rempli", () => {
    assert.equal(hasAnswers(noAnswers), false);
    assert.match(notesMessage(), /Date et heure\u00A0: $/);
    assert.equal(new URL(notesHref()).searchParams.get("text"), notesMessage());
  });

  it("ignore les valeurs inconnues du formulaire", () => {
    const data = new FormData();
    data.set("fauteuil", "toString");
    data.append("acces", "ascenseur");
    data.append("acces", "x");
    data.set("trajet", "  a \n b ");
    assert.deepEqual(readAnswers(data), { ...noAnswers, acces: ["ascenseur"], trajet: "a b" });
  });
});
