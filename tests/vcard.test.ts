import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { flight, frame, hold, pointAt, readLine, scaled } from "@/components/contact/map-camera";
import { legs, trips, world } from "@/components/contact/map-data";
import { compose, mailTo, missing } from "@/components/contact/message";
import { companyCard, fold } from "@/components/contact/vcard";
import { destinations } from "@/lib/routes";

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

describe("page contact", () => {
  it("chaque destination a son tracé, sans coupure, de Granges à l'arrivée", () => {
    assert.deepEqual(Object.keys(trips).sort(), destinations.map((d) => d.id).sort());
    const start = readLine([legs[trips.zermatt.via[0]]]).points[0];
    for (const [id, { via, stops }] of Object.entries(trips)) {
      const parts = via.map((leg) => readLine([legs[leg]]).points);
      assert.deepEqual(parts[0][0], start, id);
      parts.slice(1).forEach((p, i) => assert.deepEqual(p[0], parts[i].at(-1), `${id}, ${via[i + 1]}`));
      const line = readLine(via.map((leg) => legs[leg]));
      for (const [x, y] of line.points) assert.ok(x > 0 && y > 0 && x < world.width && y < world.height, id);
      // La longueur dessinée correspond aux kilomètres annoncés (13,1 m par unité au centre du Valais).
      const d = destinations.find((x) => x.id === id)!;
      assert.ok(Math.abs((line.total * 13.1) / 1000 / d.km - 1) < 0.12, `${id} ${(line.total * 13.1) / 1000}`);
      let before = 0;
      for (const s of stops) {
        assert.ok(s.at > before && s.at < 1, `${id}, ${s.name}`);
        before = s.at;
        const [x, y] = pointAt(line, line.total * s.at);
        assert.ok(Math.hypot(x - s.x, y - s.y) < 60, `${id}, ${s.name}`);
        assert.ok(d.profile.some((p) => p.label === s.name), `${id}, ${s.name}`);
      }
    }
  });

  it("la caméra part et arrive juste, et cadre dans la place libre", () => {
    const a = { x: 100, y: 200, k: 0.05 };
    for (const b of [{ x: 9000, y: 7000, k: 0.3 }, { x: 100, y: 200, k: 0.3 }]) {
      const { at } = flight(a, b, 1000);
      for (const [t, v] of [[0, a], [1, b]] as const)
        for (const key of ["x", "y", "k"] as const) assert.ok(Math.abs(at(t)[key] / v[key] - 1) < 1e-6, `${key} ${t}`);
    }
    const room = { left: 400, top: 100, right: 50, bottom: 50, width: 1400, height: 800 };
    const v = frame({ x0: 1000, y0: 1000, x1: 3000, y1: 2000 }, room, 10);
    const left = 700 + (1000 - v.x) * v.k;
    const right = 700 + (3000 - v.x) * v.k;
    assert.ok(left >= 399.9 && right <= 1350.1 && Math.abs(left - 400 - (1350 - right)) < 0.1);
  });

  it("agrandir garde le point visé à sa place, et glisser ne quitte pas le réseau", () => {
    const v = { x: 15000, y: 11000, k: 0.03 };
    const home = { x: 18719, y: 14879 };
    const near = scaled(scaled(v, 0.09, home), 0.27, home);
    for (const key of ["x", "y"] as const) assert.ok(Math.abs((home[key] - v[key]) * v.k - (home[key] - near[key]) * near.k) < 1e-6);

    const box = { x0: 10000, y0: 4000, x1: 26000, y1: 19000 };
    const room = { left: 400, top: 100, right: 50, bottom: 50, width: 1400, height: 800 };
    // Une vue cadrée ne bouge pas ; une vue perdue ramène le milieu de la place libre au bord du réseau.
    const framed = frame(box, room, 10);
    const kept = hold(framed, box, room);
    for (const key of ["x", "y"] as const) assert.ok(Math.abs(kept[key] - framed[key]) < 1e-6);
    const lost = hold({ x: -90000, y: 90000, k: 0.1 }, box, room);
    assert.ok(Math.abs(lost.x - (box.x0 - 175 / 0.1)) < 1e-6);
    assert.ok(Math.abs(lost.y - (box.y1 - 25 / 0.1)) < 1e-6);
  });
});

describe("message de contact", () => {
  const values = { nom: " Anne Favre ", email: "", telephone: "", message: "Bonjour,\nun trajet ?  " };

  it("se compose sans ligne vide pour ce qui n'est pas demandé", () => {
    assert.equal(compose(values), "Bonjour,\nun trajet ?\n\nAnne Favre");
    assert.equal(compose({ ...values, telephone: "079 111 22 33", email: "a@b.ch" }), "Bonjour,\nun trajet ?\n\nAnne Favre\n079 111 22 33\na@b.ch");
    // Un emoji coupé par la limite de longueur ferait échouer l'adresse.
    assert.doesNotThrow(() => mailTo(compose({ ...values, message: "Merci \ud83d" })));
    assert.ok(mailTo("a\nb").endsWith("body=a%0D%0Ab"));
  });

  it("ne demande que le nom et le message", () => {
    assert.deepEqual(missing(values), {});
    assert.deepEqual(Object.keys(missing({ ...values, nom: " ", message: "Ok" })), ["nom", "message"]);
  });
});
