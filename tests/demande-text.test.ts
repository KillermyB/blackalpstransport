import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerMessage, distance, intlPhone, momentOf, people, questionMessage } from "@/components/demande/text";
import type { TripMail } from "@/lib/email/types";

const plain = (s: string) => s.replace(/\u00A0/g, " ");
const trip: TripMail = {
  reference: "BA-7K3QX", type: "aller-retour", vehicule: "classe-v", passagers: 4, fauteuils: 1, bagages: "", vol: "",
  nom: "Claire Favre", email: "claire@example.com", telephone: "079 123 45 67", message: "",
  trajets: [
    { sens: "aller", debut: "2027-01-09T07:15:00Z", fin: "2027-01-09T09:05:00Z", depart: "Granges", arrivee: "Genève" },
    { sens: "retour", debut: "2027-07-01T22:30:00Z", fin: "2027-07-02T00:20:00Z", depart: "Genève", arrivee: "Granges" },
  ],
};

describe("page de réponse", () => {
  it("met un numéro au format international", () => {
    for (const v of ["079 123 45 67", "+41 79 123 45 67", "+41 (0)79 123 45 67", "0041 79 123 45 67", "079/123.45.67"])
      assert.equal(intlPhone(v), "41791234567", v);
    assert.equal(intlPhone("+33 6 12 34 56 78"), "33612345678");
  });

  it("écrit les dates en heure suisse, hiver comme été", () => {
    assert.equal(plain(momentOf(trip.trajets[0].debut)), "samedi 9 janvier 2027 à 8 h 15");
    assert.equal(plain(momentOf(trip.trajets[1].debut)), "vendredi 2 juillet 2027 à 0 h 30");
  });

  it("compte les jours sur le calendrier, pas par tranches de 24 heures", () => {
    const at = trip.trajets[0].debut;
    assert.equal(distance(at, Date.parse("2027-01-08T22:59:00Z")), "demain");
    assert.equal(distance(at, Date.parse("2027-01-08T23:01:00Z")), "aujourd’hui");
    assert.equal(plain(distance(at, Date.parse("2026-12-25T08:00:00Z"))), "dans 15 jours");
    assert.equal(distance(at, Date.parse("2027-01-09T07:16:00Z")), "");
  });

  it("prépare le message WhatsApp avec le mot tel quel", () => {
    const text = plain(answerMessage(trip, "confirme", "CHF 380. Votre chauffeur\u00A0: Marc."));
    assert.match(text, /^Bonjour Claire Favre, votre trajet est confirmé\./);
    assert.match(text, /Aller : samedi 9 janvier 2027 à 8 h 15, Granges → Genève\nRetour : /);
    assert.match(text, /CHF 380\. Votre chauffeur : Marc\./);
    assert.doesNotMatch(plain(answerMessage(trip, "refuse", "")), /Véhicule|\n\n\n/);
    assert.match(questionMessage({ ...trip, trajets: [{ ...trip.trajets[0], arrivee: "" }] }), /mise à disposition depuis Granges/);
    assert.equal(people(trip), "4, dont 1 en fauteuil roulant");
  });
});
