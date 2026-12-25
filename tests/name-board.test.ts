import assert from "node:assert/strict";
import { test } from "node:test";
import { mergeDraft, readDraft, showsTransportNumber } from "@/components/booking/draft";
import { knownRoute } from "@/components/booking/places";
import { charterHref, FIRST, hoursOf, LAST, moveEnd, moveStart, returnHref } from "@/components/business/day";
import {
  boardLines, boardMessage, caretInField, caretOnBoard, cleanName, departWithBoard, NAME_MAX, pastedLines, pickupPlaces, readSign, signHref,
} from "@/components/business/name-board";

const sign = (name: string, second = "") => ({ name, second });
const site = "https://x.ch";
const link = (href: string) => mergeDraft({}, readDraft(Object.fromEntries(new URL(href, site).searchParams), "2027-01-01"));

test("le nom est nettoyé et borné", () => {
  assert.equal(cleanName("  «Anna \n Rey»\u200b "), "Anna Rey");
  assert.ok(cleanName("a".repeat(90)).length <= NAME_MAX);
  assert.equal(cleanName(" \t"), "");
  assert.equal(cleanName("?! …"), "");
  assert.equal(cleanName("Zoe\u0308"), "Zo\u00EB");
  // Un caractère codé sur deux unités n'est jamais coupé en deux.
  assert.equal(cleanName("𠮷".repeat(60)), "𠮷".repeat(NAME_MAX));
  assert.equal(cleanName("علی\u200cرضا"), "علی\u200cرضا");
});

test("un nom long se coupe près du milieu", () => {
  assert.deepEqual(boardLines("Anna Rey"), ["Anna Rey"]);
  assert.deepEqual(boardLines("Monsieur Jean-Pierre Constantin"), ["Monsieur Jean-Pierre", "Constantin"]);
  assert.deepEqual(boardLines("Donaudampfschifffahrt"), ["Donaudampfschifffahrt"]);
  assert.deepEqual(boardLines("Jean-Christophe-Maximilien"), ["Jean-Christophe-", "Maximilien"]);
});

test("un collage sur plusieurs lignes remplit les deux lignes", () => {
  assert.deepEqual(pastedLines("Anna Rey\r\n\r\nNovartis SA\n"), sign("Anna Rey", "Novartis SA"));
  assert.equal(pastedLines("Anna Rey\n"), null);
  assert.equal(pastedLines(""), null);
});

test("le nom de l'invité ne change pas la route reconnue", () => {
  for (const place of pickupPlaces)
    for (const s of [sign("Anna Rey"), sign("Mme Montana"), sign("Anna Rey", "Zurich Assurances"), sign("x".repeat(60), "y".repeat(60))]) {
      const depart = departWithBoard(place, s);
      assert.equal(knownRoute(depart, "Granges"), knownRoute(place, "Granges"), depart);
      assert.ok(showsTransportNumber({ depart, arrivee: "" }), depart);
      assert.equal(link(`/reservation?${new URLSearchParams({ depart })}`).depart, depart, "le départ tient dans le champ");
    }
  assert.equal(departWithBoard("Gare de Sion", sign(" ")), "Gare de Sion");
});

test("le lien du panneau se relit, et le nom reste après le #", () => {
  const s = sign("Zoë & Fils #1", "山田 / 100%");
  const url = new URL(signHref(site, s)!);
  assert.equal(url.search, "");
  assert.deepEqual(readSign(url.hash), s);
  assert.equal(signHref(site, sign(" ")), null);
  assert.equal(readSign("#panneau"), null);
  assert.equal(readSign("#invites"), null);
});

test("sans nom, le message le dit et n'a pas de lien", () => {
  const empty = boardMessage("Sion Aéroport", sign(""), site);
  assert.match(empty, /à préciser/);
  assert.doesNotMatch(empty, /https/);
  assert.match(boardMessage("Sion Aéroport", sign("Anna Rey", "Novartis"), site), /Anna Rey, Novartis\nLieu d’arrivée\u00A0: Sion Aéroport[^]*https:\/\/x\.ch\/business-et-vip#panneau=Anna\+Rey&ligne=Novartis/);
});

test("la journée reste entre 2 et 14 heures, l'heure changée est respectée", () => {
  const day = { start: 8 * 60, end: 17 * 60 + 30 };
  assert.deepEqual(moveStart(day, 17 * 60), { start: 17 * 60, end: 19 * 60 });
  assert.deepEqual(moveEnd(day, LAST), { start: 10 * 60, end: LAST });
  for (let m = 0; m <= 1500; m += 30)
    for (const d of [moveStart(day, m), moveEnd(day, m)]) {
      assert.ok(d.start >= FIRST && d.end <= LAST && hoursOf(d) >= 2 && hoursOf(d) <= 14, JSON.stringify(d));
      const [stay, back] = [link(charterHref(d)), link(returnHref(d))];
      assert.deepEqual([stay.type, stay.dureeHeures], ["mise-a-disposition", hoursOf(d)]);
      assert.equal(back.type, "aller-retour");
      assert.equal(Number(stay.heure.slice(0, 2)) * 60 + Number(stay.heure.slice(3)), d.start);
      assert.equal(back.heure, stay.heure);
      assert.equal(back.retourHeure, d.end === LAST ? "" : `${String(Math.floor(d.end / 60)).padStart(2, "0")}:${String(d.end % 60).padStart(2, "0")}`);
    }
});

test("le curseur du champ tombe sur la bonne lettre du panneau, et inversement", () => {
  const raw = "Claire Fontannaz-Morard";
  assert.deepEqual(boardLines(raw), ["Claire", "Fontannaz-Morard"]);
  assert.deepEqual(caretOnBoard(raw, 0), { line: 0, at: 0 });
  assert.deepEqual(caretOnBoard(raw, 6), { line: 0, at: 6 });
  assert.deepEqual(caretOnBoard(raw, 7), { line: 1, at: 0 });
  assert.deepEqual(caretOnBoard(raw, raw.length), { line: 1, at: 16 });
  for (const text of [raw, "  Anna Rey", "Zoë", "Jean-Christophe Delacrétaz-Vuignier"])
    for (const [line, letters] of boardLines(text).entries())
      for (let at = line; at <= letters.length; at++) assert.deepEqual(caretOnBoard(text, caretInField(text, line, at)), { line, at }, `${text} ${line} ${at}`);
  assert.deepEqual(caretOnBoard("", 0), { line: 0, at: 0 });
});
