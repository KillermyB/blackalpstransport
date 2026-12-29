import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { formatDate, formatDateShort, formatTime, nightNote } from "@/components/booking/dates";
import { emptyContact, emptyDraft, mailRequestHref, theVehicle, toInput, tripRows, vehicleIssue, whatsappMessage, type Draft } from "@/components/booking/draft";
import { calendarFile } from "@/components/booking/ics";
import { complete, isTransportHub, knownRoute, placeSuggestions, roadEnd, suggest } from "@/components/booking/places";
import { answerMessage, questionMessage } from "@/components/demande/text";
import { knownRoad } from "@/lib/booking/time";
import { confirmedCalendar } from "@/lib/email/calendar";
import { confirmationEntreprise, demandeAvis, demandeRecue, messageRecu, nouveauMessage, nouvelleDemande, rappelVeille, trajetAnnule, trajetConfirme, trajetIndisponible } from "@/lib/email/templates";
import type { TripMail } from "@/lib/email/types";
import { vehicleById } from "@/lib/fleet";
import { localize, routeOf, routes } from "@/lib/i18n";
import { destinations, destinationsIn, placeIn } from "@/lib/routes";

/** Des mots que l'anglais n'emploie pas : il en reste un, une phrase n'est pas traduite. */
const FRENCH = /\b(?:vous|votre|nous|trajet|heures?|passagers?|appelez|réservé|avec|pour|dans|demande|départ|arrivée|retour|véhicule|à|le|du|et|un|une)\b|\u00A0[:?!]|[«»]/i;
const plain = (s: string) => s.replace(/\u00A0/g, " ");

describe("adresses", () => {
  it("mène d'une langue à l'autre, avec ce qui suit l'adresse", () => {
    assert.equal(localize("en", "/flotte?personnes=9#classe-v"), "/en/fleet?personnes=9#classe-v");
    assert.equal(localize("fr", "/flotte"), "/flotte");
    for (const href of ["https://wa.me/41", "#occasions", "tel:+41", "/demande"]) assert.equal(localize("en", href), href);
    for (const route of routes) assert.equal(routeOf(localize("en", route)), route);
  });
});

describe("dates et lieux", () => {
  it("écrit les dates et les heures à l'anglaise", () => {
    assert.equal(formatDate("2027-01-01", "en"), "Friday 1 January 2027");
    assert.equal(formatDateShort("2027-01-01", "en"), "Fri 1 January");
    assert.equal(formatTime("08:05", "en"), "08:05");
    assert.equal(nightNote("2027-01-02", "01:00", "en"), "the night between Friday and Saturday");
  });
  it("reconnaît un lieu écrit en anglais comme le même lieu en français", () => {
    for (const d of destinations) {
      assert.equal(knownRoute("Granges", placeIn("en", d.name))?.id, d.id);
      assert.deepEqual(knownRoad("Granges", placeIn("en", d.name)), knownRoad("Granges", d.name));
    }
    for (const place of placeSuggestions) assert.equal(isTransportHub(placeIn("en", place)), isTransportHub(place), place);
  });
  it("propose les noms anglais, trouvés aussi par leur nom français", () => {
    assert.deepEqual(suggest("", "", "arrivee", "en").slice(0, 2), ["Geneva Airport", "Sion Airport"]);
    assert.ok(suggest("genè", "", "arrivee", "en").includes("Geneva Airport"));
    assert.equal(complete("zer", suggest("zer", "", "arrivee", "en")), "Zermatt");
    assert.match(roadEnd({ depart: "Sion", arrivee: "Zermatt" }, "en")!.note, /shuttle train/);
    assert.deepEqual(destinationsIn("en").map((d) => d.id), destinations.map((d) => d.id));
  });
});

const draft: Draft = {
  ...emptyDraft, type: "aller-retour", depart: "Geneva Airport", arrivee: "Zermatt", passagers: 3, fauteuils: 1, vehicule: "pmr", vol: "LX 1", volRetour: "LX 2",
  bagages: "3 suitcases", panneau: "Smith", date: "2027-01-02", heure: "01:00", retourDate: "2027-01-09", retourHeure: "18:30",
};
describe("demande", () => {
  it("dit la même chose qu'en français, ligne pour ligne", () => {
    const [fr, en] = [tripRows(draft), tripRows(draft, "en")];
    assert.deepEqual([...en.trip, ...en.schedule].map((r) => r.key), [...fr.trip, ...fr.schedule].map((r) => r.key));
    assert.equal(plain(en.schedule[1].value), "Saturday 2 January 2027 at 01:00, the night between Friday and Saturday");
    assert.equal(en.trip.find((r) => r.key === "passagers")?.value, "3, including 1 wheelchair user");
  });
  it("ne laisse pas de français dans ce que le client envoie ou garde", () => {
    const contact = { ...emptyContact, nom: "Jane Smith", message: "Child seat please" };
    const texts = [
      whatsappMessage(draft, contact, "en"), decodeURIComponent(mailRequestHref(draft, contact, "en")), calendarFile(draft, 0, "BA-7K3QX", "en"),
      whatsappMessage({ ...draft, type: "mise-a-disposition" }, contact, "en"), theVehicle("classe-s", "en"), vehicleIssue(vehicleById("classe-s"), draft, "en")!,
    ];
    for (const text of texts) assert.doesNotMatch(text.replace(/UID:.*/g, ""), FRENCH);
  });
  it("garde le panneau lisible par l'agenda, et la langue pour la réponse", () => {
    assert.match(toInput(draft, emptyContact, "en").message!, /^Panneau\u00A0: Smith/);
    assert.equal(toInput(draft, emptyContact, "en").langue, "en");
    assert.equal(toInput(draft, emptyContact).langue, "fr");
  });
});

const trip: TripMail = {
  reference: "BA-7K3QX", type: "aller-retour", vehicule: "classe-v", passagers: 4, fauteuils: 0, bagages: "4 suitcases", vol: "LX 1", volRetour: "LX 2",
  nom: "Jane Smith", email: "jane@example.com", telephone: "+44 20 7946 0000", message: "Panneau\u00A0: Smith\n\nChild seat", langue: "en",
  trajets: [
    { sens: "aller", debut: "2027-01-02T00:00:00.000Z", fin: "2027-01-02T03:00:00.000Z", depart: "Geneva Airport", arrivee: "Zermatt" },
    { sens: "retour", debut: "2027-01-09T17:30:00.000Z", fin: "2027-01-09T20:30:00.000Z", depart: "Zermatt", arrivee: "Geneva Airport" },
  ],
};
const chartered: TripMail = { ...trip, type: "mise-a-disposition", trajets: [{ ...trip.trajets[0], arrivee: "" }] };
const asked = [{ sens: "aller" as const, debut: "2027-01-02T09:00:00.000Z" }];
const contact = { nom: "Jane Smith", email: "jane@example.com", telephone: "+44 20 7946 0000", message: "Hello", langue: "en" as const };

describe("e-mails", () => {
  it("écrit au client en anglais, d'un bout à l'autre", () => {
    for (const t of [trip, chartered]) {
      const mails = {
        demandeRecue: demandeRecue(t), trajetConfirme: trajetConfirme(t, { note: "", demande: asked }), trajetIndisponible: trajetIndisponible(t, { note: "" }),
        rappelAller: rappelVeille(t, { sens: "aller", note: "" }), rappelRetour: rappelVeille(t, { sens: "retour", note: "" }), trajetAnnule: trajetAnnule(t, { note: "" }), demandeAvis: demandeAvis(t), messageRecu: messageRecu(contact),
      };
      for (const [name, m] of Object.entries(mails)) {
        const seen = `${m.subject}\n${m.text}\n${m.html.replace(/<style>[\s\S]*?<\/style>|<[^>]*>/g, " ").replace(/&nbsp;/g, " ")}`.replace(/Route du Canal Neuf|Sàrl|https?:\S+/g, "");
        assert.doesNotMatch(seen, FRENCH, name);
        assert.match(m.html, /<html lang="en"/);
        assert.match(m.html, /href="[^"]*\/en"/, `${name} mène au site en anglais`);
      }
    }
    assert.match(trajetConfirme(trip, { note: "", demande: asked }).text, /The time of the outward ride has changed: 01:00, instead of 10:00\./);
    assert.match(trajetIndisponible(trip, { note: "" }).html, /\/en\/booking\?type=aller-retour/);
    assert.match(rappelVeille(trip, { sens: "aller", note: "" }).subject, /^Tonight at 01:00 · your outward ride$/);
  });
  it("garde le français pour l'entreprise, et lui dit la langue du client", () => {
    for (const m of [nouvelleDemande(trip, { lien: "https://x.ch/demande#j", agenda: true }), confirmationEntreprise(trip, { lien: "https://x.ch/demande#j", rappel: null }), nouveauMessage(contact)]) {
      assert.match(m.html, /<html lang="fr-CH"/);
      assert.match(m.text, /Langue\u00A0: Anglais/);
    }
    assert.doesNotMatch(nouvelleDemande({ ...trip, langue: undefined }, { lien: "https://x.ch/demande#j", agenda: true }).text, /Langue/);
  });
  it("joint un agenda en anglais, et répond en anglais sur WhatsApp", () => {
    for (const text of [confirmedCalendar(trip, 0).replace(/UID:.*/g, ""), answerMessage(trip, "confirme", "", asked), answerMessage(chartered, "refuse", ""), questionMessage(trip)])
      assert.doesNotMatch(text, FRENCH);
  });
});
