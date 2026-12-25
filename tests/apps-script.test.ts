import assert from "node:assert/strict";
import { beforeEach, describe, it } from "node:test";
import { loadScript } from "./helpers/apps-script";

let gas: ReturnType<typeof loadScript>;
beforeEach(() => {
  gas = loadScript();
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
  gas.post("busy", { from, to, vehicule }).busy as { start: string; end: string }[];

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
    const other = { reference: "BA-22222", empreinte: "b".repeat(64) };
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
    assert.equal(gas.post("busy", { from: "2027-01-01", to: "2029-01-01", vehicule: "classe-v" }).error, "invalid");
    assert.equal(gas.post("busy", { from: "2027-01-01", to: "2027-02-01", vehicule: "tracteur" }).error, "invalid");
  });

  it("garde le temps du trajet à vide après une course", () => {
    const leg = { sens: "aller", debut: "2027-02-03T09:00:00.000Z", fin: "2027-02-03T10:50:00.000Z", depart: "Granges", arrivee: "Genève Aéroport", avant: 0, apres: 110 };
    assert.equal(gas.post("book", booking({ trajets: [leg] })).ok, true);
    assert.equal(gas.calendar.events[0].getEndTime().toISOString(), leg.fin);
    const range = { from: "2027-02-01T00:00:00Z", to: "2027-03-01T00:00:00Z", vehicule: "classe-v" };
    assert.deepEqual(gas.post("busy", range).busy, [{ start: leg.debut, end: "2027-02-03T12:40:00.000Z" }]);
    const next = (debut: string, fin: string, reference: string) =>
      gas.post("book", booking({ reference, empreinte: reference.repeat(8), trajets: [{ ...leg, debut, fin, apres: 0 }] }));
    assert.equal(next("2027-02-03T12:00:00.000Z", "2027-02-03T12:30:00.000Z", "BA-44444").error, "conflict");
    assert.equal(next("2027-02-03T12:40:00.000Z", "2027-02-03T13:00:00.000Z", "BA-55555").ok, true);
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
    assert.deepEqual(res, { ok: true, reference: "BA-7K3QX", emailSent: true });
    const [go, ret] = gas.calendar.events;
    assert.equal(go.title, "À CONFIRMER · Granges → Genève Aéroport · Classe V · 5 pers.");
    assert.equal(ret.title, "À CONFIRMER · Genève Aéroport → Granges · Classe V · 5 pers.");
    assert.equal(ret.location, "Genève Aéroport");
    for (const detail of ["BA-7K3QX", "LX 1234", "4 valises", "Anne Rey", "+41 79 000 00 00", "anne@example.com", "Siège enfant"])
      assert.ok(go.description.includes(detail), detail);
    assert.equal(go.color, "6");
    assert.equal(gas.state.lockHeld, false);
  });

  it("intitule une mise à disposition par sa durée", () => {
    gas.post("book", booking({ type: "mise-a-disposition", trajets: [leg("aller", outbound.debut, "2027-01-20T11:00:00Z", "Sierre", "")] }));
    assert.equal(gas.calendar.events[0].title, "À CONFIRMER · Mise à disposition 4 h · Sierre · Classe V · 5 pers.");
  });

  it("est idempotent sur la référence et sur la même demande renvoyée", () => {
    gas.post("book", roundTrip());
    const sameRef = gas.post("book", roundTrip({ empreinte: "c".repeat(64) }));
    assert.deepEqual(sameRef, { ok: true, reference: "BA-7K3QX", duplicate: true, emailSent: true });
    const resent = gas.post("book", roundTrip({ reference: "BA-99999" }));
    assert.equal(resent.reference, "BA-7K3QX");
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

describe("e-mails", () => {
  it("prévient l'entreprise puis le client", () => {
    gas.post("book", roundTrip());
    const [owner, customer] = gas.mails;
    assert.deepEqual([owner.to, owner.replyTo], ["patron@gmail.com", "anne@example.com"]);
    assert.deepEqual([customer.to, customer.replyTo, customer.name], ["anne@example.com", "info@blackalpstransport.com", "Black Alps Transport"]);
    assert.ok(owner.subject.includes("mercredi 20 janvier 2027 à 08:00"));
    assert.ok(customer.body.includes("vendredi 22 janvier 2027 à 18:00"));
    assert.ok(customer.body.includes("pas encore confirmée"));
    assert.ok(owner.body.includes("Siège enfant"));
    assert.ok(!customer.body.includes("Siège enfant"), "le message libre n'est pas renvoyé au client");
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

  it("n'envoie que quelques copies à une même adresse, mais prévient toujours l'entreprise", () => {
    for (let i = 0; i < 7; i++) {
      const [debut, fin] = [`2027-01-${10 + i}T07:00:00.000Z`, `2027-01-${10 + i}T09:00:00.000Z`];
      const res = gas.post("book", booking({ reference: `BA-2222${i}`, empreinte: String(i).repeat(64), email: "Victime@example.com", trajets: [{ ...outbound, debut, fin }] }));
      assert.equal(res.ok, true);
    }
    assert.equal(gas.mails.filter((m) => m.to === "patron@gmail.com").length, 7);
    assert.equal(gas.mails.filter((m) => m.to === "Victime@example.com").length, 5);
  });

  it("un e-mail en échec ne fait pas échouer la réservation", () => {
    gas.state.mailFails = true;
    assert.deepEqual(gas.post("book", booking()), { ok: true, reference: "BA-7K3QX", emailSent: false });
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
