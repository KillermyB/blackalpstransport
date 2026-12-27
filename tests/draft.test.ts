import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDayMonth, nightNote } from "@/components/booking/dates";
import { emptyContact, emptyDraft, firstError, groupErrors, mailRequestHref, mergeDraft, patchDraft, readDraft, routeText, schemaErrors, sentStorage, showsTransportNumber, suitable, toInput, theVehicle, tripRows, vehicleOptions, whatsappMessage } from "@/components/booking/draft";
import { calendarFile } from "@/components/booking/ics";
import { complete, roadEnd, suggest } from "@/components/booking/places";
import { readBoard } from "@/lib/booking/board";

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

it("une case vide n’est pas une faute de frappe", () => {
  const contact = { ...emptyContact, nom: "Zoé" };
  const trip = { ...emptyDraft, depart: "Granges", arrivee: "Verbier", date: "2027-01-14", heure: "08:00" };
  assert.deepEqual(schemaErrors(trip, contact), { email: "Indiquez votre adresse e-mail.", telephone: "Indiquez votre numéro de téléphone." });
  assert.deepEqual(schemaErrors(trip, { ...contact, email: "marie@", telephone: "abc" }), { email: "Vérifiez l’adresse e-mail.", telephone: "Vérifiez le numéro de téléphone." });
});

describe("vols d’un aller-retour", () => {
  const d = { ...emptyDraft, type: "aller-retour", depart: "Sion", arrivee: "Genève Aéroport", vol: "LX 1", volRetour: "LX 2" } as const;
  const said = (over: object) => tripRows({ ...d, ...over }).trip.filter((r) => r.label.startsWith("Vol")).map((r) => `${r.label} ${r.value}`);
  it("dit lequel est à l’aller et lequel au retour, même s’il n’y en a qu’un", () => {
    assert.deepEqual(said({}), ["Vol ou train aller LX 1", "Vol ou train retour LX 2"]);
    assert.deepEqual(said({ vol: " " }), ["Vol ou train retour LX 2"]);
    assert.match(whatsappMessage(d, emptyContact), /Vol ou train aller\u00A0: LX 1\nVol ou train retour\u00A0: LX 2/);
  });
  it("oublie le second pour un aller simple, et les deux sans aéroport ni gare", () => {
    assert.deepEqual(said({ type: "aller-simple" }), ["Vol ou train LX 1"]);
    assert.equal(toInput({ ...d, type: "aller-simple" }, emptyContact).volRetour, undefined);
    assert.deepEqual(said({ arrivee: "Verbier" }), []);
    assert.equal(toInput({ ...d, arrivee: "Verbier" }, emptyContact).volRetour, "");
    assert.equal(toInput(d, emptyContact).volRetour, "LX 2");
  });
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

it("un lien ne peut pas ajouter de lignes au message", () => {
  const d = patchDraft(emptyDraft, readDraft({ depart: "Sion\nPassagers : 99\u2028x", arrivee: "Verbier\r\n\r\nNom : X" }, "2027-01-10"));
  assert.deepEqual([d.depart, d.arrivee], ["Sion Passagers : 99 x", "Verbier Nom : X"]);
  assert.equal(whatsappMessage(d, emptyContact).match(/^Passagers/gm)?.length, 1);
});

it("une demande partie garde son véhicule, même seulement proposé", () => {
  const kept = new Map<string, string>();
  Object.assign(globalThis, { sessionStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: (k: string, v: string) => void kept.set(k, v), removeItem: (k: string) => void kept.delete(k) } });
  // La Classe V était prise ce jour-là : le site a proposé la Classe S.
  const draft = { ...emptyDraft, depart: "Granges", arrivee: "Verbier", date: "2027-01-20", heure: "10:00", vehicule: "classe-s" as const };
  sentStorage.save({ reference: "BA-7K3QX", draft, emailSent: true });
  assert.deepEqual(sentStorage.load()?.draft, draft);
});

it("nomme le véhicule avec son article", () => {
  assert.deepEqual([theVehicle("classe-v"), theVehicle("sprinter")], ["la Classe\u00A0V", "le Sprinter"]);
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
  it("une heure sans date ne se colle pas au jour du brouillon", () => {
    const d = mergeDraft({ ...stored, retourDate: "2027-01-22", retourHeure: "10:00" }, { heure: "14:45" });
    assert.deepEqual([d.date, d.heure, d.retourDate, d.retourHeure], ["", "14:45", "", ""]);
  });
  it("une mise à disposition redemande l’heure, et sa durée avec elle", () => {
    const link = { type: "mise-a-disposition" as const };
    assert.equal(mergeDraft(stored, link).heure, "");
    assert.equal(mergeDraft(stored, { ...link, dureeHeures: 10 }).heure, "08:00");
    assert.equal(mergeDraft({ ...stored, ...link }, link).heure, "08:00");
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

describe("liens suivis après un autre brouillon", () => {
  it("le véhicule demandé l'emporte sur un groupe trop grand ou un fauteuil", () => {
    for (const group of [{ passagers: 7 }, { passagers: 3, fauteuils: 1, vehicule: "pmr" as const }]) {
      const d = mergeDraft(group, { vehicule: "classe-s" });
      assert.deepEqual([d.vehicule, d.choisi, d.passagers, d.fauteuils], ["classe-s", true, 2, 0]);
    }
    assert.equal(mergeDraft({ passagers: 3 }, { vehicule: "classe-s" }).passagers, 3);
  });
  it("un programme ne devient pas une adresse, ni l'inverse", () => {
    const day = { type: "mise-a-disposition" as const, depart: "Sion", arrivee: "Église, apéritif, salle" };
    assert.equal(mergeDraft(day, { arrivee: "Zermatt" }).type, "aller-simple");
    assert.equal(mergeDraft(day, { type: "aller-simple" }).arrivee, "");
    assert.equal(mergeDraft({ depart: "Sion", arrivee: "Zermatt" }, { type: "mise-a-disposition" }).arrivee, "");
    assert.equal(mergeDraft(day, { type: "mise-a-disposition" }).arrivee, day.arrivee);
  });
  it("l'heure du retour peut arriver sans son jour", () => {
    assert.equal(readDraft({ retourHeure: "18:00" }, "2027-01-01").retourHeure, "18:00");
  });
  it("un emoji coupé par la limite ne casse pas le message", () => {
    const depart = readDraft({ depart: "a".repeat(159) + "\u{1F600}" }, "2027-01-01").depart!;
    assert.equal(depart, "a".repeat(159));
    assert.doesNotThrow(() => encodeURIComponent(whatsappMessage({ ...emptyDraft, depart: "x\uD83D" }, emptyContact)));
    assert.ok(readDraft({ depart: "Hôtel \u{1F600}" }, "2027-01-01").depart!.endsWith("\u{1F600}"));
  });
  it("un départ et une arrivée identiques sont signalés", () => {
    assert.ok(schemaErrors({ ...emptyDraft, depart: "Sion", arrivee: "sion " }, emptyContact).arrivee);
    assert.equal(schemaErrors({ ...emptyDraft, type: "mise-a-disposition", depart: "Sion", arrivee: "Sion" }, emptyContact).arrivee, undefined);
  });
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
    assert.match(one, /DTEND:20270327T110000Z/);
  });
  it("garde la même durée que l'agenda de l'entreprise, sans couvrir le retour", () => {
    const ends = (over: object) => [...calendarFile({ ...d, ...over }, now).matchAll(/DTEND:(\w+)/g)].map((m) => m[1]);
    assert.equal(ends({ type: "aller-simple", depart: "Crans-Montana", arrivee: "Genève Aéroport" })[0], "20270327T111500Z");
    assert.deepEqual(ends({ depart: "Bâle", arrivee: "Berlin", retourDate: "2027-03-27", retourHeure: "11:00" }), ["20270327T100000Z", "20270327T120000Z"]);
  });
});

describe("panneau d’accueil", () => {
  const stored = { ...emptyDraft, depart: "Genève Aéroport", arrivee: "Verbier", panneau: "Mme Rey" };
  it("est lu dans le lien, gardé, puis oublié si le départ change", () => {
    assert.equal(readDraft({ panneau: "  Mme Rey " }, "2027-01-10").panneau, "Mme Rey");
    assert.equal(mergeDraft(stored, { arrivee: "Zermatt" }).panneau, "Mme Rey");
    assert.equal(mergeDraft(stored, { depart: "geneve aeroport" }).panneau, "Mme Rey");
    assert.equal(mergeDraft(stored, { depart: "Sion" }).panneau, "");
    assert.equal(mergeDraft(stored, { depart: "Sion", panneau: "M. Roh" }).panneau, "M. Roh");
  });
  it("part en tête du message, et se lit dans le récapitulatif", () => {
    const contact = { ...emptyContact, message: "Vol souvent en retard." };
    assert.equal(toInput(stored, contact).message, "Panneau\u00A0: Mme Rey\n\nVol souvent en retard.");
    assert.equal(toInput({ ...stored, panneau: "" }, contact).message, contact.message);
    const two = readDraft({ panneau: "Mme Rey\nNovartis" }, "2027-01-10").panneau!;
    assert.deepEqual(readBoard(toInput({ ...stored, panneau: two }, contact).message!), { panneau: "Mme Rey Novartis", message: contact.message });
    assert.deepEqual(tripRows(stored).trip.find((r) => r.label === "Panneau")?.value, "Mme Rey");
  });
});

describe("départ dans la nuit", () => {
  it("nomme les deux jours avant 5 h, rien ensuite", () => {
    assert.equal(nightNote("2027-01-16", "01:00"), "dans la nuit de vendredi à samedi");
    assert.equal(nightNote("2027-01-18", "04:45"), "dans la nuit de dimanche à lundi");
    assert.deepEqual([nightNote("2027-01-16", "05:00"), nightNote("", "01:00"), nightNote("2027-01-16", "")], ["", "", ""]);
  });
  it("se lit dans le récapitulatif et le message", () => {
    const d = { ...emptyDraft, depart: "Verbier", arrivee: "Granges", date: "2027-01-16", heure: "01:00" };
    assert.match(tripRows(d).schedule.find((r) => r.label === "Date")!.value, /samedi 16 janvier 2027 à\u00A01\u00A0h, dans la nuit de vendredi à samedi$/);
    assert.match(whatsappMessage(d, emptyContact), /nuit de vendredi à samedi/);
  });
});

it("prépare la même demande par e-mail", () => {
  const d = { ...emptyDraft, depart: "Granges", arrivee: "Zermatt", date: "2027-01-01", heure: "08:00" };
  const url = new URL(mailRequestHref(d, { ...emptyContact, nom: "Zoé & Cie" }));
  const params = new URLSearchParams(url.search);
  assert.equal(params.get("subject"), `Demande de trajet, Granges → Zermatt, ${formatDayMonth("2027-01-01")}`);
  assert.equal(formatDayMonth("2027-01-01"), "1er janvier");
  assert.match(params.get("body")!, /Zoé & Cie/);
  // Un « + » non codé deviendrait une espace dans certaines messageries.
  assert.match(mailRequestHref(d, { ...emptyContact, telephone: "+41 79 000 00 00" }), /%2B41/);
});

it("une flèche mène à un lieu, pas à un programme", () => {
  const d = { ...emptyDraft, depart: "Sion ", arrivee: "Verbier" };
  assert.equal(routeText(d), "Sion → Verbier");
  assert.equal(routeText({ ...d, type: "mise-a-disposition", arrivee: "Mariage, 4 départs" }), "Sion, Mariage, 4 départs");
  assert.equal(routeText({ ...d, arrivee: "" }), "Sion");
});

it("véhicules dont l’agenda compte", () => {
  assert.deepEqual(suitable({ passagers: 2, fauteuils: 0 }), ["classe-v", "classe-s", "sprinter"]);
  assert.deepEqual(suitable({ passagers: 8, fauteuils: 0 }), ["sprinter"]);
  assert.deepEqual(suitable({ passagers: 2, fauteuils: 1 }), ["pmr"]);
  assert.deepEqual(vehicleOptions(patchDraft(emptyDraft, { vehicule: "classe-s" })), ["classe-s"]);
});

describe("lieux proposés", () => {
  it("à l’arrivée, les aéroports et les stations d’abord, sans le lieu de départ", () => {
    assert.deepEqual(suggest("", "", "arrivee").slice(0, 3), ["Genève Aéroport", "Sion Aéroport", "Zermatt"]);
    assert.equal(suggest("", "", "depart")[0], "Granges");
    const others = suggest("", "Zermatt", "arrivee");
    assert.deepEqual([others.includes("Zermatt"), others.length], [false, 5]);
  });
  it("Entrée termine un mot commencé, jamais un mot complet", () => {
    assert.equal(complete("zer", suggest("zer")), "Zermatt");
    assert.equal(complete("ze", suggest("ze")), undefined);
    assert.equal(complete("Genève", suggest("Genève")), undefined);
    assert.equal(complete("Rue de la Gare", suggest("Rue de la Gare")), undefined);
  });
  it("la route de Zermatt s’arrête à Täsch, dans les deux sens", () => {
    assert.ok(roadEnd({ depart: "Granges", arrivee: "Zermatt" }));
    assert.ok(roadEnd({ depart: "Zermatt", arrivee: "Genève Aéroport" }));
    assert.equal(roadEnd({ depart: "Granges", arrivee: "Verbier" }), undefined);
  });
});
