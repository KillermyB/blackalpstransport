import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { answerMessage, chatHref, distance, momentOf, movedTimes, people, questionMessage, settled } from "@/components/demande/text";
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
  it("n'ouvre WhatsApp que si le numéro est sûr", () => {
    assert.equal(chatHref("079 123 45 67", "Bonjour à vous"), "https://wa.me/41791234567?text=Bonjour%20%C3%A0%20vous");
    for (const phone of ["06 12 34 56 78", "07 78 12 34 56"]) assert.equal(chatHref(phone, "Bonjour"), null);
  });

  it("dit l'ancienne et la nouvelle heure d'un trajet déplacé dans l'agenda", () => {
    const say = (sens: "aller" | "retour", debut: string) => movedTimes(trip, [{ sens, debut }]).map((m) => [m.which, plain(m.text)]);
    assert.deepEqual(say("aller", "2027-01-09T06:45:00Z"), [["de l’aller", "8 h 15, au lieu de 7 h 45"]]);
    assert.deepEqual(say("retour", "2027-06-30T22:30:00Z"), [["du retour", "vendredi 2 juillet 2027 à 0 h 30, au lieu de jeudi 1er juillet 2027 à 0 h 30"]]);
    assert.deepEqual(movedTimes(trip), []);
    assert.equal(movedTimes({ ...trip, type: "aller-simple" }, [{ sens: "aller", debut: "2027-01-09T06:45:00Z" }])[0].which, "");
    const message = plain(answerMessage(trip, "confirme", "", [{ sens: "aller", debut: "2027-01-09T06:45:00Z" }]));
    assert.match(message, /L’heure de l’aller a changé : 8 h 15, au lieu de 7 h 45\./);
  });

  it("se souvient d'une réponse que le site ne connaît plus, sans jamais revenir en arrière", () => {
    const later = (etat: "attente" | "confirme" | "refuse" | "annule", here?: "confirme" | "refuse" | "annule") => settled({ etat }, here).etat;
    assert.equal(later("attente"), undefined);
    assert.equal(later("attente", "confirme"), "confirme");
    assert.equal(later("attente", "refuse"), "refuse");
    assert.equal(later("confirme", "annule"), "annule");
    assert.equal(later("confirme", "confirme"), undefined);
    assert.equal(later("annule", "confirme"), undefined);
    assert.equal(settled({ etat: "attente" }, "confirme").annulable, false, "seul le lien de la confirmation porte les rappels");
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
    assert.match(text, /Aller : samedi 9 janvier 2027 à 8 h 15, Granges → Genève\nRetour : vendredi 2 juillet 2027 à 0 h 30, dans la nuit de jeudi à vendredi, Genève/);
    assert.match(text, /CHF 380\. Votre chauffeur : Marc\./);
    assert.doesNotMatch(plain(answerMessage(trip, "refuse", "")), /Véhicule|\n\n\n/);
    assert.match(questionMessage({ ...trip, trajets: [{ ...trip.trajets[0], arrivee: "" }] }), /mise à disposition depuis Granges/);
    assert.equal(people(trip), "4, dont 1 en fauteuil roulant");
  });
});
