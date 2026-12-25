import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { granges, legs, trips } from "@/components/contact/map-data";
import { isDark, SIZE } from "@/components/contact/qr";
import { companyCard, fold } from "@/components/contact/vcard";
import { destinations } from "@/lib/routes";
import { telHref } from "@/lib/site";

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

/** Lecteur minimal pour un QR de version 2, correction Q : 22 octets utiles, un seul bloc, sans correction d'erreur. */
function readCode(): string {
  let format = 0;
  for (const [x, y] of [[0, 8], [1, 8], [2, 8], [3, 8], [4, 8]]) format = (format << 1) | Number(isDark(x, y));
  format ^= 0b10101;
  assert.equal(format >> 3, 0b11, "niveau de correction Q");
  const mask = [
    (x: number, y: number) => (x + y) % 2, (_: number, y: number) => y % 2, (x: number) => x % 3, (x: number, y: number) => (x + y) % 3,
    (x: number, y: number) => (Math.floor(y / 2) + Math.floor(x / 3)) % 2, (x: number, y: number) => ((x * y) % 2) + ((x * y) % 3),
    (x: number, y: number) => (((x * y) % 2) + ((x * y) % 3)) % 2, (x: number, y: number) => (((x + y) % 2) + ((x * y) % 3)) % 2,
  ][format & 7];
  const reserved = (x: number, y: number) =>
    (x < 9 && y < 9) || (x > 16 && y < 9) || (x < 9 && y > 16) || x === 6 || y === 6 || (x > 15 && x < 21 && y > 15 && y < 21);
  let bits = "";
  for (let right = SIZE - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < SIZE; i++) {
      const y = up ? SIZE - 1 - i : i;
      for (const x of [right, right - 1]) if (!reserved(x, y)) bits += Number(isDark(x, y) !== (mask(x, y) === 0));
    }
  }
  const at = (from: number, size: number) => parseInt(bits.slice(from, from + size), 2);
  assert.equal(at(0, 4), 0b0100, "mode octet");
  return Array.from({ length: at(4, 8) }, (_, i) => String.fromCharCode(at(12 + i * 8, 8))).join("");
}

describe("page contact", () => {
  it("le QR code appelle le numéro du site", () => assert.equal(readCode(), telHref));

  it("chaque destination a son tracé, sans coupure, de Granges au point d'arrivée", () => {
    const ends = (d: string) => {
      const [start, ...steps] = d.slice(1).split("l").flatMap((part, i) => {
        const n = part.match(/-?\d+/g)!.map(Number);
        return i ? n.flatMap((v, k) => (k % 2 ? [[n[k - 1], v]] : [])) : [n];
      });
      return { start, end: steps.reduce((p, s) => [p[0] + s[0], p[1] + s[1]], start) };
    };
    assert.deepEqual(Object.keys(trips).sort(), destinations.map((d) => d.id).sort());
    for (const [id, { at, via }] of Object.entries(trips)) {
      let here: number[] = granges;
      for (const leg of via) {
        const { start, end } = ends(legs[leg]);
        assert.deepEqual(start, here, `${id}, ${leg}`);
        here = end;
      }
      assert.deepEqual(here, at, id);
    }
  });
});
