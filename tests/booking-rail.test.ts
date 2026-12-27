import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { emptyDraft, type Draft } from "@/components/booking/draft";
import { fitName } from "@/components/booking/name-sign";
import { relief, RouteRail } from "@/components/booking/route-rail";
import { TripLines } from "@/components/booking/ticket";

const plain = (html: string) => html.replace(/<[^>]+>/g, "").replace(/\u00A0/g, " ");
const draft = (over: Partial<Draft>): Draft => ({ ...emptyDraft, ...over });

describe("relief du trajet", () => {
  const crest = relief({ depart: "", arrivee: "" });
  const at = (depart: string, arrivee: string) => relief({ depart, arrivee });

  it("reste la crête du logo tant que la route est inconnue", () => {
    assert.equal(at("Granges", ""), crest);
    assert.equal(at("Granges", "12 rue Inconnue, Lille"), crest);
  });
  it("garde les facettes de la crête", () => {
    const summit = crest.indexOf(Math.min(...crest));
    assert.ok(Math.abs(summit / (crest.length - 1) - 906 / 1200) < 0.01);
    assert.ok(Math.min(...crest) < 7);
  });
  it("se lit dans le sens du voyage", () => {
    const round = (ys: number[]) => ys.map((y) => y.toFixed(3));
    assert.deepEqual(round(at("Zermatt", "Genève Aéroport")), round(at("Genève Aéroport", "Zermatt").toReversed()));
  });
  it("joint deux routes connues quand le trajet ne touche pas Granges", () => {
    const down = at("Crans-Montana", "Genève Aéroport");
    assert.notEqual(down, crest);
    // Le bas du cadre est en bas du dessin : on part du haut, on arrive près du lac.
    assert.ok(down[0] < 20 && down.at(-1)! > 180);
    assert.ok(down.every((y) => y >= 9.9 && y <= 196.1));
  });
});

describe("rail des questions", () => {
  const rail = (d: Draft) => plain(renderToStaticMarkup(createElement(RouteRail, { draft: d, step: "trajet", reached: "trajet", limit: "trajet", onStep: () => {} })));

  it("montre ce qu’un lien a déjà rempli", () => {
    const text = rail(draft({ type: "mise-a-disposition", heure: "08:00", dureeHeures: 6, vehicule: "classe-s", choisi: true }));
    assert.match(text, /Classe S/);
    assert.match(text, /8 h, pendant 6 h/);
  });
  it("n’annonce pas un véhicule que personne n’a choisi", () => {
    assert.doesNotMatch(rail(draft({ vehicule: "classe-v", choisi: false })), /Classe V/);
  });
});

describe("nom sur le panneau", () => {
  it("remplit la hauteur quand il est court", () => {
    assert.deepEqual(fitName(500, 80, 4, 3), { size: 80, stretch: 125 });
  });
  it("resserre les lettres avant de les rapetisser", () => {
    const { size, stretch } = fitName(500, 80, 15, 11);
    assert.equal(size, 38);
    assert.ok(stretch > 100 && stretch < 125);
    assert.deepEqual(fitName(500, 80, 25, 20), { size: 25, stretch: 100 });
  });
  it("ne descend jamais sous une taille lisible", () => {
    assert.equal(fitName(300, 80, 60, 50).size, 17);
  });
});

describe("trajet relu à la fin", () => {
  it("dit où, quand, puis le reste", () => {
    const d = draft({ depart: "Granges", arrivee: "Zermatt", type: "aller-retour", date: "2027-01-15", heure: "10:00", retourDate: "2027-01-20", retourHeure: "17:30", passagers: 2, vehicule: "classe-v", panneau: "M. Dupont" });
    const text = plain(renderToStaticMarkup(createElement(TripLines, { draft: d })));
    const order = ["Granges → Zermatt", "15 janvier 2027 à 10 h", "Retour", "20 janvier 2027 à 17 h 30", "2 passagers, Classe V", "M. Dupont"].map((t) => text.indexOf(t));
    assert.ok(order.every((n, i) => n >= 0 && (i === 0 || n > order[i - 1])), text);
  });
});
