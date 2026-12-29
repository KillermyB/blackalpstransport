import assert from "node:assert/strict";
import { test } from "node:test";
import { composeReview, missing, referenceIn } from "@/components/reviews/message";
import { reviewSchema } from "@/lib/booking/types";
import { googleScore, reviews, reviewsIn, type Review } from "@/lib/reviews";

const real: Review[] = [
  { note: 3, texte: "Correct, un peu en retard.", langue: "fr", prenom: "Anne", trajet: ["Genève Aéroport", "Geneva Airport"] },
  { note: 5, texte: "Lovely driver.", langue: "en", prenom: "Jane" },
];

test("tous les avis paraissent tels quels, avec leur trajet ou leur source", () => {
  const [anne, jane] = real;
  assert.deepEqual(reviewsIn("en", [...real, { ...jane, google: true }]), [
    { note: 3, texte: anne.texte, langue: "fr", prenom: "Anne", detail: "Geneva Airport" },
    jane,
    { ...jane, detail: "Google review" },
  ]);
});

test("la note de la fiche Google s'écrit dans la langue de la page", () => {
  assert.equal(googleScore("fr"), "5,0 sur Google, 10 avis");
  assert.equal(googleScore("en"), "5.0 on Google, 10 reviews");
});

test("les avis enregistrés sont complets, avec un prénom seul", () => {
  for (const r of reviews) {
    assert.ok(Number.isInteger(r.note) && r.note >= 1 && r.note <= 5 && r.texte.trim());
    assert.ok(!r.extrait || r.texte.includes(r.extrait), "l'extrait est repris mot pour mot");
    assert.match(r.prenom, /^[\p{L}-]+$/u, "prénom seul, sans nom de famille");
  }
});

test("par WhatsApp, l'avis part avec sa note, dans la langue de la page", () => {
  const v = { note: 4, avis: " Très bien ", nom: "Anne Rey", trajet: "", email: "", reference: "BA-7K3QX" };
  assert.equal(composeReview(v), "Mon avis sur Black Alps Transport\u00A0: 4 sur 5\n\nTrès bien\n\nAnne Rey\nRéférence\u00A0: BA-7K3QX");
  assert.equal(composeReview({ ...v, trajet: "Zermatt", reference: "" }, "en"), "My review of Black Alps Transport: 4 out of 5\n\nTrès bien\n\nAnne Rey\nRide: Zermatt");
});

test("le formulaire et le serveur demandent la même chose, avec les mêmes mots", () => {
  const nothing = { note: 0, avis: "", nom: "", trajet: "", email: "a@b.ch" };
  const issues = reviewSchema.safeParse(nothing).error!.issues.map((i) => [i.path[0], i.message]);
  assert.deepEqual(Object.fromEntries(issues), missing(nothing));
});

test("seule une vraie référence est lue dans l'adresse", () => {
  assert.equal(referenceIn("?trajet=BA-7K3QX"), "BA-7K3QX");
  for (const s of ["", "?trajet=", "?trajet=<b>", "?trajet=BA-7K3QX%0Ax"]) assert.equal(referenceIn(s), "");
});
