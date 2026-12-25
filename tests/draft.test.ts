import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { emptyContact, emptyDraft, firstError, groupErrors, mergeDraft, patchDraft, readDraft, schemaErrors, showsTransportNumber, toInput } from "@/components/booking/draft";
import { calendarFile } from "@/components/booking/ics";

describe("véhicule proposé", () => {
  it("suit la taille du groupe tant que le visiteur n’a rien choisi", () => {
    const at = (passagers: number, fauteuils = 0) => patchDraft(patchDraft(emptyDraft, { passagers }), { fauteuils }).vehicule;
    assert.deepEqual([at(1), at(7), at(8), at(16), at(3, 1)], ["classe-v", "classe-v", "sprinter", "sprinter", "pmr"]);
    assert.equal(at(9, 1), null);
  });
  it("garde le choix du visiteur s’il convient, sinon propose de nouveau", () => {
    const s = patchDraft(emptyDraft, { vehicule: "classe-s" });
    assert.equal(patchDraft(s, { passagers: 3 }).vehicule, "classe-s");
    const big = patchDraft(s, { passagers: 5 });
    assert.deepEqual([big.vehicule, big.choisi], ["classe-v", false]);
    assert.equal(patchDraft(big, { passagers: 12 }).vehicule, "sprinter");
  });
  it("relit un brouillon sans prendre la proposition pour un choix", () => {
    const again = patchDraft(emptyDraft, readDraft({ ...emptyDraft }, "2027-01-10"));
    assert.equal(again.choisi, false);
    assert.equal(patchDraft(emptyDraft, readDraft({ vehicule: "classe-s" }, "2027-01-10")).choisi, true);
  });
});

it("guide vers le premier champ manquant, dans l’ordre de la page", () => {
  assert.equal(firstError(schemaErrors(emptyDraft, emptyContact)), "depart");
  const trip = { ...emptyDraft, depart: "Granges", arrivee: "Verbier" };
  assert.equal(firstError(schemaErrors(trip, emptyContact)), "date");
  assert.equal(firstError(schemaErrors({ ...trip, date: "2027-01-14", heure: "08:00" }, emptyContact)), "nom");
});

it("demande le numéro de vol pour Malpensa", () => {
  assert.equal(showsTransportNumber({ depart: "Milan Malpensa", arrivee: "Verbier" }), true);
});

describe("valeurs d’un lien ou de l’adresse", () => {
  const today = "2027-01-10";
  it("ramène l’heure au quart d’heure, avec ou sans jour, et ignore le reste", () => {
    const at = (heure: unknown) => readDraft({ heure }, today).heure;
    assert.deepEqual(["08:00", "8:00", "14:20", "14:23", "23:59", "00:07"].map(at), ["08:00", "08:00", "14:15", "14:30", "23:45", "00:00"]);
    assert.deepEqual(["24:00", "8h30", "12:60", "", "abc", ["08:00"], null].map(at), Array(7).fill(undefined));
  });
  it("ignore les dates impossibles, passées ou trop lointaines, et borne les nombres", () => {
    const date = (v: string) => readDraft({ date: v }, today).date;
    assert.deepEqual(["2027-02-31", "2027-01-09", "2028-01-10", "10.02.2027"].map(date), Array(4).fill(undefined));
    assert.equal(date("2028-01-09"), "2028-01-09");
    assert.deepEqual(readDraft({ passagers: "99", fauteuils: "-3", type: "x", vehicule: "tank" }, today), { passagers: 16, fauteuils: 0 });
    assert.deepEqual(readDraft({ passagers: "2.5", depart: ["a", "b"] }, today), {});
  });
});

describe("lien suivi avec un brouillon", () => {
  const stored = readDraft({ ...emptyDraft, depart: "Zermatt", arrivee: "Sion", date: "2027-01-20", heure: "08:00" }, "2027-01-10");
  it("le véhicule du lien l’emporte sur un véhicule seulement proposé", () => {
    const d = mergeDraft(stored, { vehicule: "classe-s" });
    assert.deepEqual([d.vehicule, d.choisi, d.depart], ["classe-s", true, "Zermatt"]);
  });
  it("n’écrit pas le même lieu aux deux bouts", () => {
    const d = mergeDraft(stored, { arrivee: "Zermatt" });
    assert.deepEqual([d.depart, d.arrivee], ["", "Zermatt"]);
  });
  it("une autre date efface l’heure, la même la garde", () => {
    assert.equal(mergeDraft(stored, { date: "2027-01-21" }).heure, "");
    assert.equal(mergeDraft(stored, { date: "2027-01-20" }).heure, "08:00");
  });
  it("garde les fauteuils déjà comptés", () => {
    assert.equal(mergeDraft({ passagers: 4, fauteuils: 2, vehicule: "pmr" }, { vehicule: "pmr", fauteuils: 1 }).fauteuils, 2);
  });
});

it("un groupe trop grand pour le véhicule adapté est signalé", () => {
  assert.ok(groupErrors({ passagers: 8, fauteuils: 1 }).passagers);
  assert.deepEqual(groupErrors({ passagers: 7, fauteuils: 1 }), {});
  assert.deepEqual(groupErrors({ passagers: 16, fauteuils: 0 }), {});
});

it("accepte un numéro copié depuis les contacts", () => {
  const contact = { ...emptyContact, nom: "Zoé", telephone: "\u202a+41 79 000 00 00\u202c", email: "zoe@example.com " };
  const d = { ...emptyDraft, depart: "Granges", arrivee: "Sion", date: "2027-01-14", heure: "08:00" };
  assert.deepEqual(schemaErrors(d, contact), {});
  assert.equal(toInput(d, contact).telephone, "+41 79 000 00 00");
});

describe("fichier pour l’agenda", () => {
  const now = Date.parse("2027-01-10T08:00:00Z");
  const d = { ...emptyDraft, type: "aller-retour" as const, depart: "Rue de l’Église 4; Granges", arrivee: "Verbier, chalet \"Été\" 🏔️ ".repeat(3), date: "2027-03-27", heure: "10:00", retourDate: "2027-03-28", retourHeure: "10:00" };
  const file = calendarFile(d, now, "BA-7K3QX");
  const plain = file.replace(/\r\n /g, "");
  it("compte en heure suisse, été comme hiver, avec la durée de la route", () => {
    assert.match(plain, /DTSTART:20270327T090000Z\r\nDTEND:20270327T100000Z/);
    assert.match(plain, /DTSTART:20270328T080000Z/);
    assert.equal(plain.match(/BEGIN:VEVENT/g)?.length, 2);
  });
  it("se présente comme une demande à confirmer", () => {
    assert.equal(plain.match(/SUMMARY:À confirmer/g)?.length, 2);
    assert.equal(plain.match(/STATUS:TENTATIVE/g)?.length, 2);
    assert.match(plain, /BA-7K3QX/);
  });
  it("échappe les textes et plie les lignes à 75 octets", () => {
    assert.match(plain, /LOCATION:Rue de l’Église 4\\; Granges/);
    for (const line of file.split("\r\n")) assert.ok(Buffer.byteLength(line) <= 75, line);
    assert.ok(!file.replace(/\r\n/g, "").includes("\n"));
    assert.ok(!file.includes("\uFFFD"));
  });
  it("sans retour ni route connue", () => {
    const one = calendarFile({ ...d, type: "aller-simple", depart: "Bâle", arrivee: "Berlin" }, now).replace(/\r\n /g, "");
    assert.equal(one.match(/BEGIN:VEVENT/g)?.length, 1);
    assert.match(one, /DTEND:20270327T100000Z/);
  });
});
