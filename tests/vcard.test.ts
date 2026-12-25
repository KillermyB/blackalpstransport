import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { companyCard, fold } from "@/components/contact/vcard";

const unfold = (card: string) => card.replace(/\r\n /g, "");

describe("fiche de contact", () => {
  it("porte le téléphone, l'e-mail, l'adresse et le site", () => {
    const lines = unfold(companyCard()).split("\r\n");
    assert.equal(lines[0], "BEGIN:VCARD");
    assert.deepEqual(lines.slice(-2), ["END:VCARD", ""]);
    for (const line of [
      "FN:Black Alps Transport",
      "TEL;TYPE=CELL,VOICE:+41792680203",
      "EMAIL;TYPE=INTERNET,WORK:info@blackalpstransport.com",
      "ADR;TYPE=WORK:;;Route du Canal Neuf 33;Granges;Valais;3977;Suisse",
      "URL:https://www.blackalpstransport.com",
      "NOTE:Transport avec chauffeur\\, en Valais.",
    ]) assert.ok(lines.includes(line), line);
  });

  it("plie les longues lignes à 75 octets sans rien perdre", () => {
    const logo = "A1b2".repeat(400);
    const card = companyCard(logo);
    for (const line of card.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75);
    assert.ok(unfold(card).includes(`PHOTO;ENCODING=b;TYPE=PNG:${logo}\r\n`));
    const accents = "é".repeat(120);
    assert.equal(unfold(fold(accents)), accents);
  });
});
