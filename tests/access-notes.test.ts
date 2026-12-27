import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { chairWeight, chairWidth, noAnswers, noteLines, notesHref, notesMessage, readAnswers, widthDoubt, type Answers } from "@/components/access/notes";

const plain = (s: string) => s.replace(/\u00A0/g, " ");
const full: Answers = {
  fauteuil: "electrique", largeur: "68", poids: "150", accompagnant: "une", acces: ["marches", "ascenseur"],
};

describe("notes pour le chauffeur", () => {
  it("lit la largeur comme on l'écrit", () => {
    for (const v of ["65", "65cm", " 65 cm ", "65,0 cm"]) assert.equal(plain(chairWidth(v)), "65 cm de large");
    assert.equal(plain(chairWidth("65.5")), "65,5 cm de large");
    assert.equal(chairWidth("environ 70"), "largeur environ 70");
    assert.equal(chairWidth("  "), "");
  });

  it("fait relire une largeur impossible, sans la bloquer", () => {
    for (const v of ["", "40", "65,5 cm", "120", "environ 650", "26 pouces"]) assert.equal(widthDoubt(v), "", v);
    assert.equal(plain(widthDoubt("650")), "650 cm semble beaucoup. Relisez la mesure.");
    assert.equal(plain(widthDoubt("6 cm")), "6 cm semble peu. Relisez la mesure.");
    assert.equal(chairWidth("650"), "largeur 650 (à vérifier)");
    assert.equal(chairWidth("6"), "largeur 6 (à vérifier)");
  });

  it("ne note le poids que pour un fauteuil électrique", () => {
    for (const v of ["150", "150kg", "150 kilos"]) assert.equal(plain(chairWeight(v)), "150 kg");
    assert.equal(chairWeight("150 cm"), "poids 150 cm");
    assert.equal(chairWeight("environ 90 kg"), "poids environ 90 kg");
    assert.equal(plain(noteLines({ ...full, fauteuil: "manuel" })[0].value), "manuel, 68 cm de large");
  });

  it("écrit les réponses, puis laisse le trajet à compléter", () => {
    assert.deepEqual(plain(notesMessage(full)).split("\n\n")[1].split("\n"), [
      "Fauteuil : électrique, 68 cm de large, 150 kg",
      "Accompagnant : une personne",
      "Accès : des marches, un ascenseur",
      "Départ : ",
      "Arrivée : ",
      "Date et heure : ",
    ]);
    const one = plain(notesMessage({ ...noAnswers, accompagnant: "non" })).split("\n\n")[1].split("\n")[0];
    assert.equal(one, "Accompagnant : aucun");
  });

  it("oublie la largeur pour une personne qui marche", () => {
    const lines = noteLines({ ...full, fauteuil: "sans" });
    assert.deepEqual(lines.map((l) => l.label), ["Fauteuil", "Accompagnant", "Accès"]);
    assert.equal(lines[0].value, "aucun");
  });

  it("donne les questions à compléter quand rien n'est rempli", () => {
    assert.match(notesMessage(), /Date et heure\u00A0: $/);
    assert.equal(new URL(notesHref()).searchParams.get("text"), notesMessage());
  });

  it("ignore les valeurs inconnues du formulaire", () => {
    const data = new FormData();
    data.set("fauteuil", "toString");
    data.append("acces", "ascenseur");
    data.append("acces", "x");
    data.set("largeur", "  6 \n 5 ");
    assert.deepEqual(readAnswers(data), { ...noAnswers, acces: ["ascenseur"], largeur: "6 5" });
  });
});
