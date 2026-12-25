import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyOffer, offerHref, offerMessage } from "@/components/last-minute/message";

describe("message WhatsApp d'une offre Last Minute", () => {
  it("reste une question générale quand rien n'est rempli", () => {
    assert.match(offerMessage(), /^Bonjour, je vous écris au sujet de vos offres Last Minute/);
    assert.equal(offerMessage({ ...emptyOffer, route: "   " }), offerMessage());
  });

  it("n'écrit que les lignes renseignées, sans espaces en trop", () => {
    const lines = offerMessage({ route: "  A   vers B ", day: "", time: "18:30", people: "4" }).split("\n");
    assert.deepEqual(lines.slice(1), ["Trajet\u00A0: A vers B", "Heure de départ\u00A0: 18:30", "Passagers\u00A0: 4"]);
  });

  it("encode le texte dans l'adresse", () => {
    const url = new URL(offerHref({ route: "Sion & Genève", day: "vendredi", time: "", people: "" }));
    assert.equal(url.hostname, "wa.me");
    assert.match(url.searchParams.get("text")!, /Trajet\u00A0: Sion & Genève\nDate\u00A0: vendredi$/);
  });
});
