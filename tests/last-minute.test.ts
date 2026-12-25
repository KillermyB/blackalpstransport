import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { storyTimes } from "@/components/last-minute/story-time";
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

describe("durée d'une story", () => {
  const at = (iso: string) => Date.parse(iso);

  it("tombe à la même heure le lendemain quand elle vient de paraître", () => {
    assert.deepEqual(storyTimes(at("2026-12-25T08:32:00+01:00"), 0), {
      from: { day: "aujourd’hui", time: "08:32" }, until: { day: "demain", time: "08:32" }, left: 24,
    });
  });

  it("passe à la veille selon le calendrier suisse, pas celui de l'appareil", () => {
    const story = storyTimes(at("2026-12-25T00:30:00+01:00"), 1);
    assert.deepEqual([story.from, story.until], [{ day: "hier", time: "23:30" }, { day: "aujourd’hui", time: "23:30" }]);
  });

  it("dure vingt-quatre heures réelles au changement d'heure", () => {
    const story = storyTimes(at("2026-10-24T12:00:00+02:00"), 0);
    assert.deepEqual(story.until, { day: "demain", time: "11:00" });
  });
});
