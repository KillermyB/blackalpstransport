import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyOffer, offerHref, offerMessage, readTime } from "@/components/last-minute/message";

describe("message WhatsApp d'une offre Last Minute", () => {
  it("reste une question générale quand rien n'est rempli", () => {
    assert.match(offerMessage(), /^Bonjour, je vous écris au sujet de vos offres Last Minute/);
    assert.equal(offerMessage({ ...emptyOffer, route: "   " }), offerMessage());
  });

  it("n'écrit que les lignes renseignées, sans espaces en trop", () => {
    const lines = offerMessage({ route: "  A   vers B ", day: "", time: "18:30", people: "4" }).split("\n");
    assert.deepEqual(lines.slice(1), ["Trajet\u00A0: A vers B", "Heure de départ\u00A0: 18\u00A0h\u00A030", "Passagers\u00A0: 4"]);
  });

  it("encode le texte dans l'adresse", () => {
    const url = new URL(offerHref({ route: "Sion & Genève", day: "vendredi", time: "", people: "" }));
    assert.equal(url.hostname, "wa.me");
    assert.match(url.searchParams.get("text")!, /Trajet\u00A0: Sion & Genève\nDate\u00A0: vendredi$/);
  });

  it("écrit l'heure proprement, laisse les mots et refuse une heure impossible", () => {
    for (const typed of ["18:30", "18h30", "18 h 30", "1830", "18.30", "18\u00A0h\u00A030"]) assert.equal(readTime(typed), "18\u00A0h\u00A030");
    for (const typed of ["8", "8h", "08:00", "8 heures"]) assert.equal(readTime(typed), "8\u00A0h");
    assert.equal(readTime("830"), "8\u00A0h\u00A030");
    assert.equal(readTime("24h"), "24\u00A0h");
    assert.equal(readTime(" vers 6h du matin "), "vers 6h du matin");
    assert.equal(readTime(""), "");
    for (const typed of ["25:99", "24h30", "18:75", "99"]) assert.equal(readTime(typed), null);
  });
});
