import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { loadScript } from "./helpers/apps-script";

let gas: ReturnType<typeof loadScript>;
/** Horloge du script : les dates des essais restent à venir. */
const NOW = "2027-01-01T08:00:00Z";
beforeEach(() => {
  gas = loadScript({ now: NOW });
  gas.script.installer();
});

const leg = (sens: "aller" | "retour", debut: string, fin: string, depart = "Granges", arrivee = "Genève Aéroport") => ({ sens, debut, fin, depart, arrivee });
const outbound = leg("aller", "2027-01-20T07:00:00.000Z", "2027-01-20T09:00:00.000Z");
const back = leg("retour", "2027-01-22T17:00:00.000Z", "2027-01-22T19:00:00.000Z", "Genève Aéroport", "Granges");
const booking = (over: object = {}) => ({
  reference: "BA-7K3QX", empreinte: "a".repeat(64), type: "aller-simple", vehicule: "classe-v", vehiculeNom: "Classe V",
  passagers: 5, fauteuils: 0, bagages: "4 valises", vol: "LX 1234", nom: "Anne Rey", email: "anne@example.com",
  telephone: "+41 79 000 00 00", message: "Siège enfant", trajets: [outbound], ...over,
});
const roundTrip = (over: object = {}) => booking({ type: "aller-retour", trajets: [outbound, back], ...over });
const busy = (vehicule = "classe-v", from = "2027-01-01T00:00:00Z", to = "2027-02-01T00:00:00Z") =>
  (gas.post("busy", { from, to }).busy as Record<string, { start: string; end: string }[]>)[vehicule];

describe("installation et secret", () => {
  it("est répétable : un seul agenda, un secret inchangé et affiché", () => {
    const secret = gas.properties.get("SECRET")!;
    gas.script.installer();
    assert.equal(gas.calendars.length, 1);
    assert.equal(gas.calendar.name, "Black Alps · Réservations");
    assert.equal(gas.properties.get("SECRET"), secret);
    assert.match(secret, /^[0-9a-f]{64}$/);
    assert.ok(gas.logs.at(-1)!.includes(secret));
  });

  it("retrouve l'agenda par son nom si l'identifiant est perdu", () => {
    gas.properties.delete("AGENDA_ID");
    gas.script.installer();
    assert.equal(gas.calendars.length, 1);
    assert.equal(gas.post("ping").ok, true);
  });

  it("nouveauSecret invalide l'ancien", () => {
    const old = gas.properties.get("SECRET");
    gas.script.nouveauSecret();
    assert.equal(gas.post("ping", {}, old).error, "unauthorized");
    assert.equal(gas.post("ping").ok, true);
  });

  it("refuse un secret faux, absent ou d'un autre type", () => {
    const secret = gas.properties.get("SECRET")!;
    for (const wrong of ["", secret.slice(0, -1), `${secret}0`, null, 1, [secret], { a: 1 }])
      assert.deepEqual(gas.post("book", booking(), wrong), { ok: false, error: "unauthorized" });
    assert.equal(gas.calendar.events.length, 0);
  });

  it("refuse tout tant que rien n'est installé", () => {
    const fresh = loadScript();
    assert.equal(fresh.post("ping", {}, undefined).error, "not_installed");
  });

  it("répond en JSON aux requêtes illisibles et aux actions inconnues", () => {
    for (const contents of ["", "{", "null", '"x"']) assert.deepEqual(JSON.parse(gas.rawPost(contents)), { ok: false, error: "invalid" });
    assert.equal(gas.post("toString").error, "invalid");
    assert.equal(JSON.parse(gas.script.doGet().text).ok, true);
  });
});

describe("conflits", () => {
  it("une réservation du site ne bloque que son véhicule", () => {
    assert.equal(gas.post("book", booking()).ok, true);
    assert.deepEqual(busy("classe-v"), [{ start: outbound.debut, end: outbound.fin }]);
    assert.deepEqual(busy("classe-s"), []);
    const other = { reference: "BA-22222", empreinte: "b".repeat(64), email: "luc@example.com" };
    assert.deepEqual(gas.post("book", booking(other)), { ok: false, error: "conflict", sens: "aller" });
    assert.equal(gas.post("book", booking({ ...other, vehicule: "classe-s", passagers: 2 })).ok, true);
  });

  it("un événement ajouté à la main bloque tous les véhicules, sauf s'il est « Disponible »", () => {
    const manual = gas.calendar.add({ start: "2027-01-20T08:00:00Z", end: "2027-01-20T10:00:00Z" });
    assert.equal(busy("sprinter").length, 1);
    assert.equal(gas.post("book", booking()).error, "conflict");
    manual.free = true;
    assert.deepEqual(busy("sprinter"), []);
    assert.equal(gas.post("book", booking()).ok, true);
  });

  it("un congé « Toute la journée » bloque, même marqué « Disponible » par défaut", () => {
    gas.calendar.add({ start: "2027-01-19T23:00:00Z", end: "2027-01-21T23:00:00Z", allDay: true, free: true });
    assert.deepEqual(busy("pmr"), [{ start: "2027-01-19T23:00:00.000Z", end: "2027-01-21T23:00:00.000Z" }]);
    assert.equal(gas.post("book", booking()).error, "conflict");
  });

  it("un événement supprimé libère le créneau, un événement voisin ne gêne pas", () => {
    gas.post("book", booking());
    gas.calendar.events[0].deleteEvent();
    gas.calendar.add({ start: "2027-01-20T09:00:00Z", end: "2027-01-20T11:00:00Z" });
    gas.calendar.add({ start: "2027-01-20T05:00:00Z", end: "2027-01-20T07:00:00Z" });
    assert.equal(gas.post("book", booking({ reference: "BA-33333" })).ok, true);
  });

  it("vérifie aussi le retour, sans rien créer en cas de conflit", () => {
    gas.calendar.add({ start: "2027-01-22T18:00:00Z", end: "2027-01-22T18:30:00Z" });
    assert.deepEqual(gas.post("book", roundTrip()), { ok: false, error: "conflict", sens: "retour" });
    assert.equal(gas.calendar.events.length, 1);
    assert.equal(gas.mails.length, 0);
  });

  it("fusionne et limite les plages occupées, sans aucun détail", () => {
    gas.calendar.add({ title: "Privé", start: "2027-01-20T08:00:00Z", end: "2027-01-20T10:00:00Z" });
    gas.calendar.add({ start: "2027-01-20T09:00:00Z", end: "2027-01-20T12:00:00Z" });
    gas.calendar.add({ start: "2026-12-31T20:00:00Z", end: "2027-01-01T02:00:00Z" });
    assert.deepEqual(busy(), [
      { start: "2027-01-01T00:00:00.000Z", end: "2027-01-01T02:00:00.000Z" },
      { start: "2027-01-20T08:00:00.000Z", end: "2027-01-20T12:00:00.000Z" },
    ]);
    assert.equal(gas.post("busy", { from: "2027-01-01", to: "2029-01-01" }).error, "invalid");
    assert.equal(gas.post("busy", { from: "2027-02-01", to: "2027-01-01" }).error, "invalid");
  });

  it("donne tous les véhicules en une seule réponse", () => {
    gas.post("book", booking());
    const all = gas.post("busy", { from: "2027-01-01T00:00:00Z", to: "2027-02-01T00:00:00Z" }).busy as Record<string, unknown[]>;
    assert.deepEqual(Object.entries(all).map(([v, plages]) => [v, plages.length]), [["classe-s", 0], ["classe-v", 1], ["sprinter", 0], ["pmr", 0]]);
  });

  it("garde le temps du trajet à vide après une course", () => {
    const leg = { sens: "aller", debut: "2027-02-03T09:00:00.000Z", fin: "2027-02-03T10:50:00.000Z", depart: "Granges", arrivee: "Genève Aéroport", avant: 0, apres: 110 };
    assert.equal(gas.post("book", booking({ trajets: [leg] })).ok, true);
    assert.equal(gas.calendar.events[0].getEndTime().toISOString(), leg.fin);
    assert.deepEqual(busy("classe-v", "2027-02-01T00:00:00Z", "2027-03-01T00:00:00Z"), [{ start: leg.debut, end: "2027-02-03T12:40:00.000Z" }]);
    const next = (debut: string, fin: string, reference: string) =>
      gas.post("book", booking({ reference, empreinte: reference.repeat(8), trajets: [{ ...leg, debut, fin, apres: 0 }] }));
    assert.equal(next("2027-02-03T12:00:00.000Z", "2027-02-03T12:30:00.000Z", "BA-44444").error, "conflict");
    assert.equal(next("2027-02-03T12:40:00.000Z", "2027-02-03T13:00:00.000Z", "BA-55555").ok, true);
  });

  it("dit dans l'événement tout le temps gardé pour la route à vide, avant et après", () => {
    const said = (avant: number, apres: number, reference: string, vehicule: string) => {
      gas.post("book", booking({ reference, empreinte: reference.repeat(8), vehicule, trajets: [{ ...outbound, avant, apres }] }));
      return gas.calendar.events.at(-1)!.description.split("est une estimation.")[1];
    };
    assert.equal(said(50, 110, "BA-44444", "classe-v"), " Le site garde aussi 50 min avant et 110 min après le trajet pour la route à vide.");
    assert.equal(said(50, 0, "BA-55555", "classe-s"), " Le site garde aussi 50 min avant le trajet pour la route à vide.");
    assert.equal(said(0, 110, "BA-66666", "sprinter"), " Le site garde aussi 110 min après le trajet pour la route à vide.");
    assert.equal(said(0, 0, "BA-77777", "pmr"), "");
  });

  it("n'enregistre rien si le verrou est pris", () => {
    gas.state.lockFree = false;
    assert.deepEqual(gas.post("book", booking()), { ok: false, error: "locked" });
    assert.equal(gas.calendar.events.length, 0);
  });
});

describe("enregistrement", () => {
  it("crée deux événements complets pour un aller-retour et libère le verrou", () => {
    const res = gas.post("book", roundTrip());
    assert.deepEqual(res, { ok: true, reference: "BA-7K3QX", version: 0, corrected: false, duplicate: false, emailSent: true });
    const [go, ret] = gas.calendar.events;
    assert.equal(go.title, "À CONFIRMER · Granges → Genève Aéroport · Classe V · 5 pers.");
    assert.equal(ret.title, "À CONFIRMER · Genève Aéroport → Granges · Classe V · 5 pers.");
    assert.equal(ret.location, "Genève Aéroport");
    for (const detail of ["BA-7K3QX", "LX 1234", "4 valises", "Anne Rey", "+41 79 000 00 00", "anne@example.com", "Siège enfant"])
      assert.ok(go.description.includes(detail), detail);
    assert.equal(go.color, "6");
    assert.equal(gas.state.lockHeld, false);
  });

  it("note dans l’agenda le vol de chaque trajet, et les deux dans les e-mails", () => {
    gas.post("book", roundTrip({ volRetour: "LX 5678" }));
    const [go, ret] = gas.calendar.events.map((e) => e.description);
    assert.ok(go.includes("LX 1234") && !go.includes("LX 5678"));
    assert.ok(ret.includes("LX 5678") && !ret.includes("LX 1234"));
    for (const m of gas.mails) assert.match(m.body, /Vol ou train aller\u00A0: LX 1234[\s\S]*Vol ou train retour\u00A0: LX 5678/);
  });

  it("intitule une mise à disposition par sa durée", () => {
    gas.post("book", booking({ type: "mise-a-disposition", trajets: [leg("aller", outbound.debut, "2027-01-20T11:00:00Z", "Sierre", "")] }));
    assert.equal(gas.calendar.events[0].title, "À CONFIRMER · Mise à disposition 4 h · Sierre · Classe V · 5 pers.");
  });

  it("reconnaît la même demande renvoyée, sans second événement ni second e-mail", () => {
    gas.post("book", roundTrip());
    const resent = gas.post("book", roundTrip({ reference: "BA-99999" }));
    assert.deepEqual(resent, { ok: true, reference: "BA-7K3QX", version: 0, corrected: false, duplicate: true, emailSent: true });
    assert.equal(gas.calendar.events.length, 2);
    assert.equal(gas.mails.length, 2);
  });

  it("complète une demande interrompue au lieu de la doubler", () => {
    gas.post("book", roundTrip());
    gas.calendar.events[1].deleteEvent();
    const res = gas.post("book", roundTrip({ reference: "BA-99999" }));
    assert.equal(res.reference, "BA-7K3QX");
    assert.deepEqual(gas.calendar.events.map((e) => e.getTag("reference")), ["BA-7K3QX", "BA-7K3QX"]);
  });

  it("complète une demande interrompue même si son propre trajet à vide touche le trajet manquant", () => {
    const sameDay = { trajets: [{ ...outbound, apres: 110 }, { ...back, debut: "2027-01-20T10:30:00.000Z", fin: "2027-01-20T12:20:00.000Z", avant: 110 }] };
    gas.post("book", roundTrip(sameDay));
    assert.equal(gas.calendar.events.length, 2);
    gas.calendar.events[1].deleteEvent();
    assert.equal(gas.post("book", roundTrip({ ...sameDay, reference: "BA-99999" })).reference, "BA-7K3QX");
    assert.equal(gas.calendar.events.length, 2);
  });

  it("annule l'aller si le retour échoue", () => {
    gas.calendar.failOnCreate = 2;
    assert.deepEqual(gas.post("book", roundTrip()), { ok: false, error: "error" });
    assert.equal(gas.calendar.events.length, 0);
    assert.equal(gas.mails.length, 0);
    assert.equal(gas.state.lockHeld, false);
  });

  it("ne laisse pas d'événement sans étiquette", () => {
    gas.calendar.failOnTag = true;
    assert.equal(gas.post("book", booking()).ok, false);
    assert.equal(gas.calendar.events.length, 0);
  });

  it("refuse une demande incohérente", () => {
    for (const over of [
      { trajets: [] }, { trajets: "x" }, { trajets: [null] }, { trajets: [back] }, { trajets: [outbound, back] },
      { trajets: [{ ...outbound, fin: outbound.debut }] }, { vehicule: "tracteur" }, { passagers: 40 }, { type: "constructor" },
      { email: "a@example.com,b@example.com" }, { nom: "" }, { reference: "x" },
    ])
      assert.deepEqual(gas.post("book", booking(over)), { ok: false, error: "invalid" }, JSON.stringify(over));
    assert.equal(gas.calendar.events.length, 0);
  });
});

describe("même trajet, demande corrigée", () => {
  const corrected = { reference: "BA-99999", empreinte: "d".repeat(64), message: "Deux sièges enfant", passagers: 6, email: "ANNE@example.com" };

  it("met la demande à jour sans entrer en conflit avec elle-même", () => {
    gas.post("book", roundTrip());
    const res = gas.post("book", roundTrip(corrected));
    assert.deepEqual(res, { ok: true, reference: "BA-7K3QX", version: 1, corrected: true, duplicate: false, emailSent: true });
    assert.equal(gas.calendar.events.length, 2);
    for (const ev of gas.calendar.events) {
      assert.match(ev.title, /^À CONFIRMER · .* · 6 pers\.$/);
      assert.ok(ev.description.includes("Deux sièges enfant") && ev.description.includes("BA-7K3QX"));
    }
    assert.equal(gas.mails.length, 4, "l'entreprise reçoit la correction");
    assert.ok(gas.mails[2].htmlBody.includes("Demande corrigée par le client") && gas.mails[2].body.includes("remplace la précédente"));
    assert.equal(gas.post("book", roundTrip(corrected)).duplicate, true);
    assert.equal(gas.mails.length, 4);
  });

  it("reste un conflit pour une autre adresse, une autre heure ou un autre véhicule déjà pris", () => {
    gas.post("book", booking());
    assert.equal(gas.post("book", booking({ ...corrected, email: "luc@example.com" })).error, "conflict");
    const later = { ...outbound, debut: "2027-01-20T07:15:00.000Z" };
    assert.equal(gas.post("book", booking({ ...corrected, trajets: [later] })).error, "conflict");
  });

  it("ne corrige rien si le trajet ajouté est en conflit", () => {
    gas.post("book", booking());
    gas.calendar.add({ start: "2027-01-22T18:00:00Z", end: "2027-01-22T18:30:00Z" });
    assert.equal(gas.post("book", roundTrip(corrected)).error, "conflict");
    assert.ok(gas.calendar.events[0].description.includes("Siège enfant"));
  });

  it("ne touche plus à un trajet confirmé, depuis le site ou à la main dans l'agenda", () => {
    gas.post("book", booking());
    const [ev] = gas.calendar.events;
    gas.post("statut", { reference: "BA-7K3QX", statut: "confirme" });
    assert.deepEqual(gas.post("book", booking(corrected)), { ok: false, error: "confirmed" });
    assert.ok(ev.title.startsWith("CONFIRMÉ · Granges") && ev.description.includes("Siège enfant"));

    const other = { reference: "BA-22222", email: "luc@example.com", vehicule: "classe-s", passagers: 2 };
    gas.post("book", booking({ ...other, empreinte: "e".repeat(64) }));
    gas.calendar.events[1].title = "Confirmé avec Luc par téléphone";
    assert.equal(gas.post("book", booking({ ...other, reference: "BA-33333", empreinte: "f".repeat(64) })).error, "confirmed");
    assert.equal(gas.mails.length, 4, "aucun e-mail pour une correction refusée");
  });

  it("retrouve un événement déplacé, et garde l'heure choisie par l'entreprise", () => {
    gas.post("book", booking());
    const [ev] = gas.calendar.events;
    ev.start = new Date("2027-01-20T10:30:00.000Z");
    ev.end = new Date("2027-01-20T12:30:00.000Z");
    assert.equal(gas.post("book", booking(corrected)).corrected, true);
    assert.equal(gas.calendar.events.length, 1);
    assert.equal(ev.start.toISOString(), "2027-01-20T10:30:00.000Z");
    assert.ok(ev.description.includes("Deux sièges enfant"));
  });

  it("reconnaît « CONFIRMÉ » écrit à la main, avec ou sans accent, mais pas un autre mot", () => {
    for (const [i, title] of ["CONFIRMÉ · Rey", "CONFIRME", "Confirme : Anne", "confirme\u0301e", " CONFIRMÉS"].entries()) {
      const mine = { email: `c${i}@example.com`, trajets: [{ ...outbound, debut: `2027-01-${10 + i}T07:00:00.000Z`, fin: `2027-01-${10 + i}T09:00:00.000Z` }] };
      gas.post("book", booking({ ...mine, reference: `BA-2222${i}`, empreinte: String(i).repeat(64) }));
      gas.calendar.events.at(-1)!.title = title;
      assert.equal(gas.post("book", booking({ ...corrected, ...mine, empreinte: `${i}d`.repeat(32) })).error, "confirmed", title);
      assert.equal(gas.calendar.events.at(-1)!.title, title);
    }
    gas.post("book", booking());
    const last = gas.calendar.events.at(-1)!;
    last.title = "CONFIRMER avec Anne";
    assert.equal(gas.post("book", booking(corrected)).corrected, true);
    gas.post("statut", { reference: "BA-22221", statut: "annule" });
    last.title = "CONFIRME · Granges";
    gas.post("statut", { reference: "BA-7K3QX", statut: "annule" });
    assert.equal(last.title, "ANNULÉ · Granges");
  });

  it("dit qu'un trajet est confirmé, même si la demande revient à l'identique", () => {
    gas.post("book", roundTrip());
    gas.calendar.events[1].title = "CONFIRMÉ · retour";
    for (const again of [roundTrip({ reference: "BA-99999" }), booking(corrected)])
      assert.deepEqual(gas.post("book", again), { ok: false, error: "confirmed" });
    assert.equal(gas.calendar.events.length, 2, "le retour confirmé reste, même si le client n'en veut plus");
    assert.equal(gas.mails.length, 2);
  });

  it("retrouve un retour déplacé de plusieurs jours, sans en créer un second", () => {
    gas.post("book", roundTrip());
    const ret = gas.calendar.events[1];
    [ret.start, ret.end] = [new Date("2027-01-25T17:00:00.000Z"), new Date("2027-01-25T19:00:00.000Z")];
    assert.equal(gas.post("book", roundTrip(corrected)).corrected, true);
    assert.deepEqual(gas.calendar.events.map((e) => e.start.toISOString()), [outbound.debut, "2027-01-25T17:00:00.000Z"]);
    assert.ok(ret.description.includes("Deux sièges enfant"));
  });

  it("retour demandé à une autre date : il remplace l'ancien", () => {
    gas.post("book", roundTrip());
    const later = { ...back, debut: "2027-01-26T17:00:00.000Z", fin: "2027-01-26T19:00:00.000Z" };
    assert.equal(gas.post("book", roundTrip({ ...corrected, trajets: [outbound, later] })).corrected, true);
    assert.deepEqual(gas.calendar.events.map((e) => e.start.toISOString()), [outbound.debut, later.debut]);
  });

  it("compte les corrections, aussi quand le client revient en arrière ou renvoie la même", () => {
    const versions = [booking(), booking(corrected), booking(), booking()].map((b) => gas.post("book", b));
    assert.deepEqual(versions.map((v) => [v.version, v.corrected, v.duplicate]), [[0, false, false], [1, true, false], [2, true, false], [2, true, true]]);
  });

  it("aller-retour corrigé en aller simple : le retour ne bloque plus le véhicule", () => {
    gas.post("book", roundTrip());
    assert.equal(gas.post("book", booking(corrected)).corrected, true);
    assert.deepEqual(gas.calendar.events.map((e) => e.getTag("trajet")), ["aller"]);
    assert.equal(busy().length, 1);
  });
});

describe("statut", () => {
  const now = new Date(NOW);
  const at = (days: number, hour: string) => `${new Date(now.getTime() + days * 86_400_000).toISOString().slice(0, 10)}T${hour}:00.000Z`;
  const trip = (over: object = {}) =>
    booking({ type: "aller-retour", trajets: [leg("aller", at(20, "07:00"), at(20, "09:00")), leg("retour", at(22, "17:00"), at(22, "19:00"), "Genève Aéroport", "Granges")], ...over });
  const set = (statut?: string, reference = "BA-7K3QX") => gas.post("statut", { reference, statut });

  it("lit, confirme, puis annule : titre, couleur et créneau", () => {
    gas.post("book", trip());
    const trajets = [{ sens: "aller", debut: at(20, "07:00") }, { sens: "retour", debut: at(22, "17:00") }];
    assert.deepEqual(set(), { ok: true, statut: "attente", empreinte: "a".repeat(64), trajets });
    assert.deepEqual(set("confirme"), { ok: true, statut: "confirme" });
    assert.deepEqual(gas.calendar.events.map((e) => [e.title.split(" · ")[0], e.color, e.free]), [["CONFIRMÉ", "10", false], ["CONFIRMÉ", "10", false]]);
    assert.equal(set().statut, "confirme");
    assert.deepEqual(set("annule"), { ok: true, statut: "annule" });
    assert.deepEqual(gas.calendar.events.map((e) => [e.title, e.color, e.free])[0], ["ANNULÉ · Granges → Genève Aéroport · Classe V · 5 pers.", "8", true]);
  });

  it("un refus libère le créneau, que l'on ne peut plus confirmer", () => {
    gas.post("book", trip());
    set("refuse");
    assert.deepEqual(set("confirme"), { ok: false, error: "invalid" });
    const again = gas.post("book", trip({ reference: "BA-99999" }));
    assert.equal(again.reference, "BA-99999", "la même demande renvoyée après un refus est une nouvelle demande");
    assert.equal(gas.calendar.events.length, 4);
    assert.equal(set(undefined, "BA-99999").statut, "attente");
  });

  it("donne l'heure de l'agenda, sauf si l'événement est passé en « Toute la journée »", () => {
    gas.post("book", trip());
    const [go, ret] = gas.calendar.events;
    go.start = new Date(at(20, "08:30"));
    ret.allDay = true;
    assert.deepEqual(set().trajets, [{ sens: "aller", debut: at(20, "08:30") }]);
  });

  it("un refus libère aussi un événement passé en « Toute la journée »", () => {
    gas.post("book", trip());
    const [go, ret] = gas.calendar.events;
    go.allDay = true;
    const taken = () => busy("classe-v", at(19, "00:00"), at(21, "00:00")).length;
    assert.equal(taken(), 1);
    set("refuse");
    assert.equal(taken(), 0);
    ret.free = false;
    assert.equal(busy("classe-v", at(21, "00:00"), at(23, "00:00")).length, 1, "remis sur « Occupé » à la main, il bloque de nouveau");
  });

  it("suit un événement déplacé et renommé à la main, sans toucher aux autres", () => {
    gas.post("book", trip());
    const other = gas.calendar.add({ title: "Vacances", start: at(30, "07:00"), end: at(30, "09:00") });
    const [go] = gas.calendar.events;
    go.start = new Date(at(25, "07:00"));
    go.end = new Date(at(25, "09:00"));
    go.title = "Confirmé · Anne";
    set("annule");
    assert.equal(go.title, "ANNULÉ · Anne");
    assert.equal(other.title, "Vacances");
  });

  it("refuse une référence inconnue ou un statut faux", () => {
    gas.post("book", trip());
    assert.equal(set("confirme", "BA-ZZZZZ").error, "not_found");
    for (const [s, ref] of [["attente", "BA-7K3QX"], ["toString", "BA-7K3QX"], ["confirme", "x"]] as const) assert.equal(set(s, ref).error, "invalid");
  });
});

describe("e-mails", () => {
  it("prévient l'entreprise puis le client", () => {
    gas.post("book", roundTrip());
    const [owner, customer] = gas.mails;
    assert.deepEqual([owner.to, owner.replyTo], ["patron@gmail.com", "anne@example.com"]);
    assert.deepEqual([customer.to, customer.replyTo, customer.name], ["anne@example.com", "info@blackalpstransport.com", "Black Alps Transport"]);
    assert.ok(owner.subject.includes("mercredi 20 janvier 2027 à 08:00"));
    assert.ok(customer.body.includes("vendredi 22 janvier 2027 à 18:00"));
    assert.ok(customer.body.includes("pas encore confirmée\u00A0:"));
    assert.ok(owner.body.includes("Siège enfant"));
    assert.ok(!customer.body.includes("Siège enfant"), "le message libre n'est pas renvoyé au client");
  });

  it("écrit en anglais au client qui a réservé en anglais, en français à l'entreprise", () => {
    gas.post("book", booking({ langue: "en", vol: "LX 1" }));
    const [owner, customer] = gas.mails;
    assert.ok(owner.body.includes("Langue\u00A0: Anglais") && owner.subject.startsWith("À confirmer"));
    assert.match(customer.subject, /^Your booking request BA-/);
    assert.match(customer.body, /January 2027 at \d\d:\d\d/);
    assert.ok(customer.body.includes("It is not confirmed yet"));
    assert.doesNotMatch(customer.body, /\b(?:vous|votre|janvier|Véhicule|Passagers)\b/);
    assert.ok(gas.calendar.events[0].description.includes("Anglais"));
  });

  it("nomme la nuit d'un départ avant 5 h, dans l'objet comme dans le texte", () => {
    gas.post("book", booking({ trajets: [{ ...outbound, debut: "2027-01-18T00:00:00.000Z", fin: "2027-01-18T02:00:00.000Z" }] }));
    for (const text of [gas.mails[0].subject, gas.mails[1].body]) assert.ok(text.includes("lundi 18 janvier 2027 à 01:00, dans la nuit de dimanche à lundi"), text);
    gas.post("book", booking({ email: "luc@example.com", trajets: [{ ...outbound, debut: "2027-01-19T04:00:00.000Z", fin: "2027-01-19T06:00:00.000Z" }] }));
    assert.ok(!gas.mails[2].subject.includes("nuit"));
  });

  it("prévient l'entreprise au renvoi si l'e-mail d'une correction n'était pas parti", () => {
    gas.post("book", booking());
    const fixed = booking({ empreinte: "d".repeat(64), message: "Deux sièges enfant" });
    gas.state.mailFails = true;
    assert.equal(gas.post("book", fixed).emailSent, false);
    gas.state.mailFails = false;
    assert.equal(gas.post("book", fixed).emailSent, true);
    assert.equal(gas.mails.length, 4);
    assert.match(gas.mails[2].subject, /^Corrigée, à confirmer · /);
    assert.ok(gas.mails[2].body.includes("Deux sièges enfant"));
    gas.post("book", fixed);
    assert.equal(gas.mails.length, 4, "une seule fois");
  });

  it("échappe le HTML, retire les retours à la ligne et neutralise les liens", () => {
    gas.post("book", booking({
      nom: 'Eve <img src=x onerror=alert(1)>\r\nBcc: tous@example.com https://pirate.example/x',
      message: `<script>alert("a")</script> & 'b'\nligne 2`,
    }));
    const [owner, customer] = gas.mails;
    for (const mail of [owner, customer]) {
      assert.doesNotMatch(mail.htmlBody, /<(img|script)/);
      assert.doesNotMatch(mail.subject, /[\r\n]/);
    }
    assert.ok(owner.htmlBody.includes("&lt;script&gt;alert(&quot;a&quot;)&lt;/script&gt; &amp; &#39;b&#39;<br>ligne 2"));
    assert.ok(!customer.body.includes("pirate.example") && !customer.htmlBody.includes("pirate.example"));
    assert.doesNotMatch(gas.calendar.events[0].description, /[<>]/);
  });

  it("ne laisse aucun nom de domaine cliquable dans l'e-mail du client", () => {
    gas.post("book", booking({ bagages: "GAGNEZ pirate.example/x maintenant", trajets: [{ ...outbound, arrivee: "St.Gallen, pirate.example" }] }));
    const customer = gas.mails[1];
    for (const text of [customer.body, customer.htmlBody]) assert.doesNotMatch(text, /pirate\.example/);
    assert.ok(customer.body.includes("St. Gallen"));
    assert.ok(gas.mails[0].body.includes("pirate.example"), "l'entreprise lit le texte d'origine");
  });

  it("montre le nom du panneau à part, dans l'e-mail comme dans l'agenda", () => {
    gas.post("book", booking({ message: "Panneau\u00A0: M. & Mme Rey\n\nSiège enfant" }));
    const plain = (s: string) => s.replace(/\u00A0/g, " ");
    const [owner, customer] = gas.mails;
    for (const text of [owner.body, gas.calendar.events[0].description])
      assert.ok(plain(text).includes("Panneau : M. & Mme Rey\nNom : Anne Rey") && plain(text).includes("Message : Siège enfant"), text);
    assert.ok(!customer.body.includes("Panneau"));
    gas.post("book", booking({ reference: "BA-22222", empreinte: "b".repeat(64), vehicule: "classe-s", passagers: 2, message: "Le panneau : au parking" }));
    assert.ok(plain(gas.mails[2].body).includes("Message : Le panneau : au parking"));
  });

  it("garde tout un message de 1000 caractères, même avec un long panneau", () => {
    const message = `Panneau : ${"P".repeat(200)}\n\n${"m".repeat(1000)}`;
    gas.post("book", booking({ message }));
    assert.ok(gas.calendar.events[0].description.includes("m".repeat(1000)));
  });

  it("refuse la sixième demande sans réponse d'une même adresse, pas la suivante après une réponse", () => {
    const ask = (i: number, email = "anne@example.com") =>
      gas.post("book", booking({ reference: `BA-2222${i}`, empreinte: String(i).repeat(64), email, trajets: [{ ...outbound, debut: `2027-01-${10 + i}T07:00:00.000Z`, fin: `2027-01-${10 + i}T09:00:00.000Z` }] }));
    for (let i = 0; i < 5; i++) assert.equal(ask(i).ok, true);
    assert.deepEqual(ask(5, "ANNE@example.com"), { ok: false, error: "too_many" });
    assert.equal(ask(4).duplicate, true, "la même demande renvoyée passe toujours");
    assert.equal(ask(6, "luc@example.com").ok, true);
    gas.post("statut", { reference: "BA-22220", statut: "confirme" });
    assert.equal(ask(5).ok, true);
  });

  it("n'envoie que quelques copies à une même adresse, mais prévient toujours l'entreprise", () => {
    for (let i = 0; i < 7; i++) {
      const [debut, fin] = [`2027-01-${10 + i}T07:00:00.000Z`, `2027-01-${10 + i}T09:00:00.000Z`];
      const res = gas.post("book", booking({ reference: `BA-2222${i}`, empreinte: String(i).repeat(64), email: "Victime@example.com", trajets: [{ ...outbound, debut, fin }] }));
      assert.equal(res.ok, true);
      gas.post("statut", { reference: `BA-2222${i}`, statut: "refuse" });
    }
    assert.equal(gas.mails.filter((m) => m.to === "patron@gmail.com").length, 7);
    assert.equal(gas.mails.filter((m) => m.to === "Victime@example.com").length, 5);
  });

  it("garde les trente derniers e-mails du jour pour l'entreprise", () => {
    gas.state.quota = 30;
    assert.equal(gas.post("book", booking()).emailSent, false);
    assert.deepEqual(gas.mails.map((m) => m.to), ["patron@gmail.com"]);
    gas.state.quota = 31;
    const next = booking({ reference: "BA-22222", empreinte: "b".repeat(64), vehicule: "classe-s", passagers: 2 });
    assert.equal(gas.post("book", next).emailSent, true);
    assert.equal(gas.mails.length, 3);
  });

  it("n'envoie rien quand le site s'en charge", () => {
    assert.deepEqual(gas.post("book", booking({ emails: false })), { ok: true, reference: "BA-7K3QX", version: 0, corrected: false, duplicate: false, emailSent: false });
    assert.equal(gas.calendar.events.length, 1);
    assert.equal(gas.mails.length, 0);
  });

  it("un e-mail en échec ne fait pas échouer la réservation", () => {
    gas.state.mailFails = true;
    assert.deepEqual(gas.post("book", booking()), { ok: true, reference: "BA-7K3QX", version: 0, corrected: false, duplicate: false, emailSent: false });
    assert.equal(gas.calendar.events.length, 1);
    assert.ok(!gas.logs.join("\n").includes("anne@example.com"));
  });

  it("transmet un message de contact, et signale un échec", () => {
    const contact = { nom: "Anne\nRey", email: "anne@example.com", telephone: "079 000 00 00", message: "Bonjour <b>" };
    assert.deepEqual(gas.post("contact", contact), { ok: true, emailSent: true });
    assert.equal(gas.mails[0].to, "patron@gmail.com");
    assert.equal(gas.mails[0].replyTo, "anne@example.com");
    assert.equal(gas.mails[0].subject, "Message du site · Anne Rey");
    assert.ok(gas.mails[0].htmlBody.includes("Bonjour &lt;b&gt;"));
    gas.state.mailFails = true;
    assert.equal(gas.post("contact", contact).ok, false);
    assert.equal(gas.post("contact", { ...contact, email: "pas une adresse" }).error, "invalid");
  });
});
