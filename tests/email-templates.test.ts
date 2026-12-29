import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { describe, it } from "node:test";
import { mailSiteUrl, unlink } from "@/lib/email/layout";
import {
  confirmationEntreprise, demandeAvis, demandeRecue, messageRecu, nouveauMessage, nouvelAvis, nouvelleDemande, rappelVeille, trajetAnnule, trajetConfirme, trajetIndisponible,
} from "@/lib/email/templates";
import type { ContactMail, Email, TripMail } from "@/lib/email/types";
import { destinations } from "@/lib/routes";

const trip = (over: Partial<TripMail> = {}): TripMail => ({
  reference: "BA-7K3QX",
  type: "aller-simple",
  trajets: [{ sens: "aller", debut: "2027-01-02T08:30:00.000Z", fin: "2027-01-02T09:40:00.000Z", depart: "Granges", arrivee: "Zermatt" }],
  vehicule: "classe-v",
  passagers: 4,
  fauteuils: 0,
  bagages: "4 valises",
  vol: "",
  nom: "Camille Rey",
  email: "exemple@exemple.ch",
  telephone: "079 000 00 00",
  message: "MESSAGE-LIBRE",
  ...over,
});
const back = trip({
  type: "aller-retour",
  trajets: [
    { sens: "aller", debut: "2027-03-27T08:30:00.000Z", fin: "2027-03-27T10:20:00.000Z", depart: "Sierre", arrivee: "Genève Aéroport" },
    { sens: "retour", debut: "2027-03-28T08:30:00.000Z", fin: "2027-03-28T10:20:00.000Z", depart: "Genève Aéroport", arrivee: "Sierre" },
  ],
});
const contact = (over: Partial<ContactMail> = {}): ContactMail => ({ nom: "Camille Rey", email: "exemple@exemple.ch", telephone: "+41 79 000 00 00", message: "MESSAGE-LIBRE", ...over });
const lien = "https://www.blackalpstransport.com/demande#jeton";

const toClient = (t: TripMail, note = "", c = contact()): Record<string, Email> => ({
  demandeRecue: demandeRecue(t),
  trajetConfirme: trajetConfirme(t, { note }),
  trajetIndisponible: trajetIndisponible(t, { note }),
  rappelVeille: rappelVeille(t, { sens: "aller", note }),
  trajetAnnule: trajetAnnule(t, { note }),
  messageRecu: messageRecu(c),
});
const toCompany = (t: TripMail, c = contact()): Record<string, Email> => ({
  nouvelleDemande: nouvelleDemande(t, { lien, agenda: true }),
  confirmationEntreprise: confirmationEntreprise(t, { lien, rappel: "2027-01-01T17:00:00.000Z" }),
  nouveauMessage: nouveauMessage(c),
});
const all = (t: TripMail, note = "", c = contact()) => Object.entries({ ...toClient(t, note, c), ...toCompany(t, c) });
/** Espaces ordinaires, pour comparer. */
const plain = (s: string) => s.replace(/\u00A0/g, " ");

describe("e-mails", () => {
  it("demande un avis sans trier, sans cadeau, et sans rien de cliquable venu du formulaire", () => {
    const evil = `"><img src=x onerror=alert(1)> evil.com`;
    const m = demandeAvis(trip({ nom: evil, message: "MESSAGE-LIBRE" }));
    assert.ok(!/<img src=x|MESSAGE-LIBRE/.test(m.html) && !/evil\.com/.test(m.text));
    assert.match(m.html, /href="https:\/\/www\.blackalpstransport\.com\/avis\?trajet=BA-7K3QX"/);
    assert.match(m.text, /quel qu’il soit/);
    assert.doesNotMatch(m.subject + m.text, /réduction|offert|cadeau|bon d’achat|étoiles|positif/i);
  });
  it("transmet un avis échappé, avec sa note", () => {
    const m = nouvelAvis({ note: 1, avis: `<script>x</script>\nDéçue`, nom: "Anne\r\nBcc: x@y.ch", email: "anne@example.com", trajet: "", reference: "" });
    assert.ok(!m.html.includes("<script>x") && !/[\r\n]/.test(m.subject));
    assert.ok(m.text.includes("1 sur 5") && !/Trajet\u00A0:|undefined/.test(m.text));
  });
  it("échappe tout ce qui vient d'un formulaire ou de l'entreprise", () => {
    const evil = `"><img src=x onerror=alert(1)><b>'&`;
    const t = trip({ nom: evil, bagages: evil, vol: evil, message: evil, reference: evil, telephone: evil, email: evil });
    t.trajets[0].depart = evil;
    t.trajets[0].arrivee = evil;
    for (const [name, m] of all(t, evil, { nom: evil, email: evil, telephone: evil, message: evil })) {
      assert.ok(!/<img src=x|<b>|onerror=alert\(1\)>/.test(m.html), name);
      assert.equal((m.html.match(/<img /g) ?? []).length, 1, name);
    }
    assert.ok(!nouvelleDemande(trip(), { lien: `https://x.ch/"onclick="y`, agenda: false }).html.includes(`"onclick="`));
  });

  it("n'annonce ni prix, ni condition, ni emphase", () => {
    for (const [name, m] of all(trip()))
      assert.ok(!/CHF|\d\s*(francs|€|Fr\.)|gratuit|sans frais|rembours|garanti|24\/7|24 h|\d+ ?%|!(?!important|DOCTYPE|--|\[)/i.test(m.subject + m.text), name);
  });

  it("donne des objets courts et utiles", () => {
    const s = Object.fromEntries(all(trip()).map(([k, m]) => [k, m.subject]));
    assert.equal(s.demandeRecue, "Votre demande est bien arrivée · samedi 2 janvier, 9 h 30");
    assert.equal(s.trajetConfirme, "Votre trajet est confirmé · samedi 2 janvier, 9 h 30");
    assert.equal(s.rappelVeille, "Demain à 9 h 30 · votre trajet avec chauffeur");
    assert.equal(s.nouvelleDemande, "À confirmer · samedi 2 janvier, 9 h 30 · Camille Rey · BA-7K3QX");
    for (const [name, m] of all(trip({ nom: `Camille\r\nBcc: x@y.ch ${"a".repeat(200)}` }))) {
      assert.ok(m.subject.length <= 130, `${name} ${m.subject.length}`);
      assert.ok(!/[\r\n]/.test(m.subject), name);
    }
  });

  it("ne recopie pas le message libre tant que l'adresse n'est pas vérifiée", () => {
    for (const [name, m] of Object.entries(toClient(trip()))) assert.ok(!(m.html + m.text).includes("MESSAGE-LIBRE"), name);
    for (const [name, m] of Object.entries(toCompany(trip()))) assert.ok(m.html.includes("MESSAGE-LIBRE") && m.text.includes("MESSAGE-LIBRE"), name);
  });

  it("coupe les liens dans les e-mails au client", () => {
    assert.equal(unlink("https://evil.com/x Rey"), "… Rey");
    assert.equal(unlink("WWW.evil.com"), "…");
    assert.equal(unlink("evil.com/x"), "evil. com/x");
    assert.equal(unlink("evil。com"), "evil. com");
    assert.equal(unlink("a@evil.co.uk"), "a @ evil. co. uk");
    assert.equal(unlink("12.5 km, Rue du Rhône 3"), "12.5 km, Rue du Rhône 3");
    const t = trip({ nom: "Gagnez sur evil.com", bagages: "http://evil.com/a", vol: "ftp://evil.com" });
    t.trajets[0].depart = "www.evil.com";
    t.trajets[0].arrivee = "e\u200bvil.com";
    for (const [name, m] of Object.entries(toClient(t, "", contact({ nom: "evil.com" })))) {
      // Le lien « Choisir une autre date » porte les lieux dans son adresse, chez nous.
      const visible = m.html.replace(/href="[^"]*"/g, "") + m.text.replace(/https:\/\/www\.blackalpstransport\.com\S*/g, "");
      assert.ok(!/evil\.com/i.test(visible), name);
      for (const [, href] of m.html.matchAll(/href="([^"]*)"/g))
        assert.ok(/^(tel:|mailto:info@|https:\/\/wa\.me\/|https:\/\/www\.blackalpstransport\.com)/.test(href), `${name} ${href}`);
    }
  });

  it("affiche l'heure suisse, en hiver comme en été", () => {
    const m = trajetConfirme(back, { note: "" });
    // Dans la nuit du 27 au 28 mars 2027, la Suisse passe à l'heure d'été.
    assert.ok(plain(m.text).includes("Aller, samedi 27 mars 2027, 9 h 30"), m.text);
    assert.ok(plain(m.text).includes("Retour, dimanche 28 mars 2027, 10 h 30"));
    const late = trip();
    late.trajets[0].debut = "2027-07-31T22:15:00.000Z";
    assert.ok(plain(rappelVeille(late, { sens: "aller", note: "" }).text).includes("dimanche 1er août 2027"));
    assert.equal(rappelVeille(late, { sens: "aller", note: "" }).subject, "Cette nuit à 0 h 15 · votre trajet avec chauffeur");
  });

  it("rappelle le bon sens du trajet", () => {
    const m = rappelVeille(back, { sens: "retour", note: "" });
    assert.ok(plain(m.text).includes("Demain, 10 h 30"));
    assert.ok(plain(m.text).includes("Rendez-vous : Genève Aéroport"));
    assert.ok(m.html.includes("/email/geneve-aeroport-retour.png"));
  });

  it("dit à quel trajet appartient chaque vol, et ne rappelle que celui du lendemain", () => {
    const t = { ...back, vol: "LX 1111", volRetour: "LX 2222" };
    for (const m of [demandeRecue(t), trajetConfirme(t, { note: "" }), nouvelleDemande(t, { lien, agenda: true })])
      assert.match(plain(m.text), /Vol ou train aller\s*: LX 1111[\s\S]*Vol ou train retour\s*: LX 2222/);
    const eve = (sens: "aller" | "retour") => plain(rappelVeille(t, { sens, note: "" }).text);
    assert.ok(eve("aller").includes("LX 1111") && !eve("aller").includes("LX 2222"));
    assert.ok(eve("retour").includes("LX 2222") && !eve("retour").includes("LX 1111"));
  });

  it("montre le mot de l'entreprise, et rien quand il est vide", () => {
    for (const f of [trajetConfirme, trajetIndisponible, trajetAnnule]) {
      assert.ok(f(trip(), { note: "Chauffeur : Dominique\nÀ demain" }).html.includes("Chauffeur : Dominique<br>À demain"));
      assert.ok(!f(trip(), { note: " \n " }).text.includes("«"));
    }
  });

  it("a une version texte complète, sans balise", () => {
    for (const [name, m] of all(trip(), "Un mot")) {
      assert.ok(!/<\/?[a-z]|&(amp|nbsp|#39);|undefined|null|NaN/.test(m.text), name);
      assert.ok(!/>(undefined|null|NaN)|NaN/.test(m.html), name);
      if (name !== "messageRecu" && name !== "nouveauMessage")
        for (const part of ["Granges", "Zermatt", "9 h 30", "BA-7K3QX"]) assert.ok(plain(m.text).includes(part), `${name} ${part}`);
    }
    for (const m of Object.values(toClient(trip()))) for (const part of ["079 268 02 03", "wa.me/41792680203", "Route du Canal Neuf 33"]) assert.ok(m.text.includes(part), part);
    const company = nouvelleDemande(trip(), { lien, agenda: true });
    for (const part of [lien, "079 000 00 00", "https://wa.me/41790000000", "exemple@exemple.ch"]) assert.ok(company.text.includes(part), part);
  });

  it("ne propose WhatsApp que si l'indicatif est sûr", () => {
    const wa = (telephone: string) => /https:\/\/wa\.me\/(\d+)/.exec(nouvelleDemande(trip({ telephone }), { lien, agenda: true }).text)?.[1];
    assert.equal(wa("+41 (0)79 000 00 00"), "41790000000");
    assert.equal(wa("0033 6 00 00 00 00"), "33600000000");
    assert.equal(wa("06 00 00 00 00"), undefined);
    assert.equal(wa("027 000 00 00"), undefined);
  });

  it("compose un numéro étranger sans indicatif tel qu'il est écrit, jamais comme un numéro suisse", () => {
    const tel = (telephone: string) => /href="tel:([^"]+)"/.exec(nouvelleDemande(trip({ telephone }), { lien, agenda: true }).html)?.[1];
    assert.equal(tel("06 12 34 56 78"), "0612345678");
    assert.equal(tel("079 268 02 03"), "+41792680203");
    assert.equal(tel("+33 (0)6 12 34 56 78"), "+33612345678");
  });

  it("dit au client que l'heure a changé, avec l'ancienne", () => {
    const moved = trajetConfirme(trip(), { note: "", demande: [{ sens: "aller", debut: "2027-01-02T08:00:00.000Z" }] });
    for (const text of [moved.text, moved.html]) assert.match(plain(text).replace(/&nbsp;/g, " "), /L’heure a changé : 9 h 30, au lieu de 9 h/);
    assert.ok(plain(trajetConfirme(back, { note: "", demande: [{ sens: "retour", debut: "2027-03-28T07:30:00.000Z" }] }).text).includes("L’heure du retour a changé"));
    assert.ok(!trajetConfirme(trip(), { note: "" }).text.includes("a changé"));
  });

  it("signale une demande corrigée à l'entreprise, dès l'objet", () => {
    const m = nouvelleDemande(trip(), { lien, agenda: true, corrected: true });
    assert.equal(m.subject, "Corrigée, à confirmer · samedi 2 janvier, 9 h 30 · Camille Rey · BA-7K3QX");
    assert.ok(m.text.includes("Demande corrigée"));
    assert.ok(!nouvelleDemande(trip(), { lien, agenda: true }).text.includes("orrigée"));
  });

  it("donne au nom du panneau sa propre ligne, et ne le répète pas dans le message", () => {
    const t = trip({ message: "Panneau\u00A0: M. & Mme Rey\n\nSiège enfant" });
    const m = nouvelleDemande(t, { lien, agenda: true });
    assert.ok(plain(m.text).includes("Panneau : M. & Mme Rey"));
    assert.equal(m.text.split("Mme Rey").length, 2);
    assert.ok(m.html.includes("M. &amp; Mme Rey") && m.html.includes("Siège enfant"));
  });

  it("annonce la langue des e-mails et le « rien n'est réservé » avant confirmation", () => {
    for (const [name, m] of all(trip())) assert.match(m.html, /<html[^>]* lang="fr-CH"/, name);
    assert.ok(plain(demandeRecue(trip()).text).includes("D’ici là, rien n’est réservé."));
  });

  it("reste léger, avec une image qui existe pour chaque destination, dans les deux sens", () => {
    const legs = destinations.flatMap((d) => [["Granges", d.name], [d.name, "Granges"]]).concat([["Martigny", "Paris"], ["Granges", ""]]);
    for (const [depart, arrivee] of legs) {
      const t = trip({ type: arrivee ? "aller-simple" : "mise-a-disposition", message: "é".repeat(1000) });
      Object.assign(t.trajets[0], { depart, arrivee });
      for (const [name, m] of all(t, "é".repeat(1000))) {
        assert.ok(Buffer.byteLength(m.html) < 60_000, name);
        const file = /src="([^"]+)"/.exec(m.html)![1];
        assert.ok(file.startsWith(`${mailSiteUrl()}/email/`));
        assert.ok(existsSync(join(process.cwd(), "public", new URL(file).pathname)), file);
      }
    }
  });

  it("ne donne pas les kilomètres depuis Granges à qui part d'ailleurs", () => {
    assert.ok(plain(demandeRecue(trip()).text).includes("65 km de route"));
    const t = trip();
    t.trajets[0].depart = "Sion, Avenue de la Gare";
    assert.ok(!/65\skm/.test(demandeRecue(t).text));
    t.trajets[0] = { ...t.trajets[0], depart: "Crans-Montana", arrivee: "Sion Aéroport" };
    assert.ok(plain(demandeRecue(t).text).startsWith("30 km de route, environ 40 min sans trafic.\n"), "la durée de /voyage-et-loisirs");
    assert.ok(plain(nouvelleDemande(t, { lien, agenda: true }).text).includes("30 km, environ 40 min"));
  });

  it("nomme la nuit d'un départ avant 5 h dans chaque e-mail, et le rappel ne dit pas « demain »", () => {
    const t = trip();
    t.trajets[0] = { ...t.trajets[0], debut: "2027-01-16T00:00:00.000Z", fin: "2027-01-16T01:50:00.000Z" };
    for (const [name, m] of all(t)) {
      if (name === "messageRecu" || name === "nouveauMessage") continue;
      assert.ok(m.text.includes("dans la nuit de vendredi à samedi"), name);
      if (name !== "rappelVeille") assert.ok(plain(m.text).includes("Samedi 16 janvier 2027, dans la nuit de vendredi à samedi, 1 h"), m.text);
    }
    const reminder = rappelVeille(t, { sens: "aller", note: "" });
    assert.equal(reminder.subject, "Cette nuit à 1 h · votre trajet avec chauffeur");
    assert.ok(plain(reminder.text).includes("Cette nuit, 1 h") && !/demain/i.test(reminder.text));
    for (const [name, m] of all(trip())) assert.ok(!m.text.includes("dans la nuit"), name);
  });

  it("« Choisir une autre date » garde la durée d'une mise à disposition", () => {
    const t = trip({ type: "mise-a-disposition" });
    t.trajets[0] = { ...t.trajets[0], fin: "2027-01-02T18:30:00.000Z", arrivee: "" };
    const m = trajetIndisponible(t, { note: "" });
    assert.match(m.html, /reservation\?[^"]*dureeHeures=10/);
    assert.ok(plain(m.text).includes("Mise à disposition, 10 heures"));
    assert.ok(!trajetIndisponible(trip(), { note: "" }).html.includes("dureeHeures"));
  });
});
