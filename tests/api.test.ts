import "./helpers/server-only";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it, mock } from "node:test";
import { monthRange } from "@/lib/booking/time";
import { bookingConfig } from "@/lib/booking/types";
import { fleet } from "@/lib/fleet";
import { loadScript } from "./helpers/apps-script";

type Handler = (request: Request) => Promise<Response>;
let reservation: Handler;
let contact: Handler;
let availability: Handler;
let forgetBusy: () => void;

const HOST = "blackalps-git-essai.vercel.app";
const SCRIPT_URL = "https://script.google.com/macros/s/test/exec";
const SECRET = "secret-de-test";
let ip = 0;
let logs: string[] = [];

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
const booking = (over: object = {}) => ({
  type: "aller-simple", depart: "Granges", arrivee: "Genève", date: day(20), heure: "10:00", vehicule: "classe-v",
  passagers: 4, nom: "Anne Rey", email: "anne@example.com", telephone: "+41 79 000 00 00", ...over,
});
const message = (over: object = {}) => ({ nom: "Anne Rey", email: "anne@example.com", telephone: "079 000 00 00", message: "Bonjour à vous", ...over });

function post(body: unknown, headers: Record<string, string> = {}) {
  return new Request(`https://${HOST}/api/test`, {
    method: "POST",
    headers: { host: HOST, origin: `https://${HOST}`, "content-type": "application/json", "x-forwarded-for": `10.0.0.${++ip}`, ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}
const get = (query: string) => new Request(`https://${HOST}/api/disponibilites?${query}`, { headers: { host: HOST, "x-forwarded-for": `10.0.1.${++ip}` } });

const fetchMock = mock.method(globalThis, "fetch");
const google = (answer: object | string | Error, status = 200) =>
  fetchMock.mock.mockImplementation(async () => {
    if (answer instanceof Error) throw answer;
    return new Response(typeof answer === "string" ? answer : JSON.stringify(answer), { status });
  });
const sent = () => JSON.parse(String(fetchMock.mock.calls[0].arguments[1]!.body));
const configure = () => {
  process.env.GOOGLE_SCRIPT_URL = SCRIPT_URL;
  process.env.GOOGLE_SCRIPT_SECRET = SECRET;
};

before(async () => {
  reservation = (await import("@/app/api/reservation/route")).POST;
  contact = (await import("@/app/api/contact/route")).POST;
  availability = (await import("@/app/api/disponibilites/route")).GET;
  forgetBusy = (await import("@/lib/booking/google")).forgetBusy;
  delete process.env.RESEND_API_KEY;
  for (const level of ["error", "warn"] as const) mock.method(console, level, (...args: unknown[]) => void logs.push(args.join(" ")));
});
beforeEach(() => {
  logs = [];
  forgetBusy();
  configure();
  google(new Error("aucun appel prévu"));
  fetchMock.mock.resetCalls();
});
after(() => mock.restoreAll());

async function expectStatus(response: Response, status: number) {
  const body = await response.json();
  assert.equal(response.status, status, JSON.stringify(body));
  return body;
}

describe("POST /api/reservation", () => {
  it("enregistre et renvoie la référence de l'agenda", async () => {
    google({ ok: true, reference: "BA-7K3QX", emailSent: false });
    const response = await reservation(post(booking({ type: "aller-retour", retourDate: day(22), retourHeure: "18:00", vol: "LX 1", volRetour: " LX 2 " })));
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await expectStatus(response, 200), { ok: true, reference: "BA-7K3QX", emailSent: false });
    assert.ok(logs.some((l) => l.includes("copie au client")));
    assert.equal(fetchMock.mock.calls[0].arguments[0], SCRIPT_URL);
    const body = sent();
    assert.equal(body.secret, SECRET);
    assert.equal(body.action, "book");
    assert.match(body.reference, /^BA-/);
    assert.equal(body.vehiculeNom, "Classe V");
    assert.deepEqual(body.trajets.map((t: { sens: string }) => t.sens), ["aller", "retour"]);
    assert.deepEqual([body.vol, body.volRetour], ["LX 1", "LX 2"]);
    assert.ok(!("ba_controle" in body));
    assert.equal(body.emails, true, "sans Resend, le script envoie les e-mails");
  });

  it("la même demande porte la même empreinte, une autre non", async () => {
    google({ ok: true, reference: "BA-7K3QX" });
    const prints: string[] = [];
    for (const over of [{}, {}, { passagers: 5 }]) {
      fetchMock.mock.resetCalls();
      await reservation(post(booking(over)));
      prints.push(sent().empreinte);
    }
    assert.equal(prints[0], prints[1]);
    assert.notEqual(prints[0], prints[2]);
  });

  it("503 not_configured si l'agenda n'est pas relié, ou mal relié", async () => {
    delete process.env.GOOGLE_SCRIPT_SECRET;
    assert.equal((await expectStatus(await reservation(post(booking())), 503)).code, "not_configured");
    configure();
    for (const url of ["", "pas une adresse", "https://script.google.com/macros/s/test/dev", "https://exemple.com/exec"]) {
      process.env.GOOGLE_SCRIPT_URL = url;
      assert.equal((await expectStatus(await reservation(post(booking())), 503)).code, "not_configured", url);
    }
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it("409 en cas de conflit, sur l'aller ou le retour", async () => {
    google({ ok: false, error: "conflict", sens: "aller" });
    const go = await expectStatus(await reservation(post(booking())), 409);
    assert.equal(go.code, "unavailable");
    assert.ok(go.fields.heure);
    assert.match(go.message, /demande déjà envoyée\u00A0\? Appelez-nous au 079 268 02 03\.$/);
    google({ ok: false, error: "conflict", sens: "retour" });
    assert.ok((await expectStatus(await reservation(post(booking())), 409)).fields.retourHeure);
  });

  it("dit pourquoi l'agenda refuse un trajet confirmé ou une sixième demande, sans accuser un champ", async () => {
    for (const [error, message] of [["confirmed", /déjà confirmé.*répondez à l’e-mail de confirmation/], ["too_many", /cinq demandes en attente/]] as const) {
      google({ ok: false, error });
      const body = await expectStatus(await reservation(post(booking())), 409);
      assert.deepEqual([body.code, body.fields], ["invalid", undefined]);
      assert.match(body.message, message);
    }
    assert.equal(logs.length, 0, "ce sont des refus normaux, pas des pannes");
  });

  it("502 pour une page HTML, une réponse incomplète, un délai dépassé ou un refus", async () => {
    const answers = [
      "<!DOCTYPE html><title>Erreur</title>", "null", { ok: true }, { ok: false, error: "unauthorized" }, { ok: false, error: SECRET },
      new DOMException("délai", "TimeoutError"), new TypeError("fetch failed"),
    ];
    for (const answer of answers) {
      google(answer as object);
      assert.equal((await expectStatus(await reservation(post(booking())), 502)).code, "error");
    }
    assert.equal(logs.length, answers.length);
    assert.doesNotMatch(logs.join("\n"), new RegExp(`${SECRET}|anne|Rey|macros`, "i"));
  });

  it("pose un délai maximal sur l'appel", async () => {
    google({ ok: true, reference: "BA-7K3QX" });
    await reservation(post(booking()));
    assert.ok(fetchMock.mock.calls[0].arguments[1]!.signal instanceof AbortSignal);
  });

  it("refuse clairement un champ piège rempli, sans rien perdre en silence", async () => {
    const body = await expectStatus(await reservation(post(booking({ ba_controle: "http://spam.example" }))), 400);
    assert.deepEqual([body.ok, body.code], [false, "error"]);
    assert.equal(fetchMock.mock.callCount(), 0);
    assert.match(logs.join("\n"), /champ piège/);
    assert.doesNotMatch(logs.join("\n"), /spam|anne/i);
  });

  it("nettoie un numéro et une adresse copiés depuis les contacts", async () => {
    google({ ok: true, reference: "BA-7K3QX", emailSent: true });
    const pasted = booking({ telephone: "\u202a+41\u00a079\u2011000\u201100\u201100\u202c", email: "\u200banne@example.com\u00a0" });
    assert.equal((await expectStatus(await reservation(post(pasted)), 200)).emailSent, true);
    assert.deepEqual([sent().telephone, sent().email], ["+41 79-000-00-00", "anne@example.com"]);
  });

  it("refuse une autre origine, un autre type de contenu, un corps trop gros ou illisible", async () => {
    for (const origin of ["https://pirate.example", "null", `https://${HOST}.pirate.example`])
      await expectStatus(await reservation(post(booking(), { origin })), 403);
    const bare = post(booking());
    bare.headers.delete("origin");
    await expectStatus(await reservation(bare), 403);
    await expectStatus(await reservation(post(booking(), { "content-type": "text/plain" })), 415);
    await expectStatus(await reservation(post(booking({ message: "x".repeat(20_000) }))), 413);
    await expectStatus(await reservation(post("{")), 400);
    await expectStatus(await reservation(post("null")), 400);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it("rattache chaque erreur à son champ, en français", async () => {
    const body = await expectStatus(await reservation(post(booking({ email: "x", nom: "", passagers: 2.5, arrivee: "", vehicule: "velo" }))), 400);
    assert.equal(body.code, "invalid");
    assert.deepEqual(Object.keys(body.fields).sort(), ["email", "nom", "passagers", "vehicule"]);
    assert.equal(body.fields.email, "Vérifiez l’adresse e-mail.");
    assert.doesNotMatch(Object.values(body.fields).join(" "), /Invalid|expected/);
    const later = await expectStatus(await reservation(post(booking({ arrivee: "", date: "2027-02-31" }))), 400);
    assert.ok(later.fields.arrivee);
    assert.ok((await expectStatus(await reservation(post(booking({ date: "2027-02-31" }))), 400)).fields.date);
  });

  it("respecte la capacité de chaque véhicule", async () => {
    google({ ok: true, reference: "BA-7K3QX" });
    for (const v of fleet) {
      await expectStatus(await reservation(post(booking({ vehicule: v.id, passagers: v.maxPassengers }))), 200);
      if (v.maxPassengers < 16)
        assert.ok((await expectStatus(await reservation(post(booking({ vehicule: v.id, passagers: v.maxPassengers + 1 }))), 400)).fields.passagers);
      const wheelchair = await reservation(post(booking({ vehicule: v.id, passagers: 2, fauteuils: 1 })));
      if (v.id === "pmr") await expectStatus(wheelchair, 200);
      else assert.ok((await expectStatus(wheelchair, 400)).fields.vehicule);
    }
  });

  it("renvoie vers le téléphone pour un départ trop proche, refuse un départ trop lointain", async () => {
    const soon = await expectStatus(await reservation(post(booking({ date: day(-1) }))), 422);
    assert.equal(soon.code, "too_soon");
    assert.ok(soon.message.includes("079 268 02 03"));
    await expectStatus(await reservation(post(booking({ date: day(bookingConfig.maxDaysAhead + 5) }))), 400);
  });

  it("limite les envois répétés d'une même adresse, sans gêner les autres", async () => {
    google({ ok: true, reference: "BA-7K3QX" });
    const same = { "x-forwarded-for": "203.0.113.9" };
    for (let i = 0; i < 6; i++) await expectStatus(await reservation(post(booking(), same)), 200);
    assert.equal((await expectStatus(await reservation(post(booking(), same)), 429)).code, "rate_limited");
    await expectStatus(await reservation(post(booking())), 200);
  });

  it("limite aussi le nombre de demandes sur une journée", async () => {
    google({ ok: true, reference: "BA-7K3QX" });
    const same = { "x-forwarded-for": "203.0.113.10" };
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      for (let i = 0; i < 20; i++) {
        await expectStatus(await reservation(post(booking(), same)), 200);
        mock.timers.tick(10 * 60_000);
      }
      assert.equal((await expectStatus(await reservation(post(booking(), same)), 429)).code, "rate_limited");
      mock.timers.tick(86_400_000);
      await expectStatus(await reservation(post(booking(), same)), 200);
    } finally {
      mock.timers.reset();
    }
  });

  it("refuse un numéro tronqué et deux fois le même lieu, écrit autrement", async () => {
    const short = await expectStatus(await reservation(post(booking({ telephone: "079 268 02" }))), 400);
    assert.deepEqual(short.fields, { telephone: "Il manque des chiffres au numéro de téléphone." });
    const same = await expectStatus(await reservation(post(booking({ depart: "Genève, aéroport", arrivee: "GENEVE  AEROPORT" }))), 400);
    assert.deepEqual(same.fields, { arrivee: "Le départ et l’arrivée sont au même endroit." });
  });

  it("compte les fauteuils parmi les passagers", async () => {
    const body = await expectStatus(await reservation(post(booking({ vehicule: "pmr", passagers: 1, fauteuils: 2 }))), 400);
    assert.match(body.fields.passagers, /fauteuil roulant parmi les passagers/);
  });

  it("laisse passer un message complet avec un long nom de panneau, et un numéro de vol détaillé", async () => {
    google({ ok: true, reference: "BA-7K3QX" });
    const message = `Panneau\u00A0: ${"P".repeat(200)}\n\n${"m".repeat(1000)}`;
    const vol = "EasyJet EZS1234 depuis Londres Gatwick";
    await expectStatus(await reservation(post(booking({ message, vol }))), 200);
    assert.deepEqual([sent().message, sent().vol], [message, vol]);
  });
});

describe("POST /api/contact", () => {
  it("transmet, refuse et signale comme la réservation", async () => {
    google({ ok: true, emailSent: true });
    assert.deepEqual(await expectStatus(await contact(post(message())), 200), { ok: true });
    assert.deepEqual(Object.keys(sent()).sort(), ["action", "email", "message", "nom", "secret", "telephone"]);
    assert.ok((await expectStatus(await contact(post(message({ message: "" }))), 400)).fields.message);
    await expectStatus(await contact(post(message(), { origin: "https://pirate.example" })), 403);
    google("<html>");
    assert.equal((await expectStatus(await contact(post(message())), 502)).code, "error");
    fetchMock.mock.resetCalls();
    await expectStatus(await contact(post(message({ ba_controle: "x" }))), 400);
    delete process.env.GOOGLE_SCRIPT_URL;
    assert.equal((await expectStatus(await contact(post(message())), 503)).code, "not_configured");
    assert.equal(fetchMock.mock.callCount(), 0);
  });
});

describe("GET /api/disponibilites", () => {
  const month = () => day(20).slice(0, 7);
  const busy = (over: object = {}) => ({ ok: true, busy: { "classe-s": [], "classe-v": [], sprinter: [], pmr: [], ...over } });

  it("ne renvoie que des heures, gardées brièvement en cache", async () => {
    const slot = { start: "2027-01-20T07:00:00.000Z", end: "2027-01-20T09:00:00.000Z" };
    google(busy({ "classe-v": [{ ...slot, title: "Anne Rey" }] }));
    const response = await availability(get(`mois=${month()}&vehicule=classe-v`));
    assert.match(response.headers.get("cache-control")!, /s-maxage=30/);
    assert.deepEqual(await expectStatus(response, 200), { ok: true, configured: true, busy: [slot] });
  });

  it("déborde d'un jour de chaque côté du mois, pour les courses et trajets à vide à cheval", async () => {
    google(busy());
    const { start, end } = monthRange(month())!;
    await expectStatus(await availability(get(`mois=${month()}&vehicule=classe-v`)), 200);
    assert.deepEqual([Date.parse(sent().from), Date.parse(sent().to)], [+start - 86_400_000, +end + 86_400_000]);
  });

  it("interroge Google une fois pour tous les véhicules et tous les visiteurs, pendant trente secondes", async () => {
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      google(busy());
      await Promise.all(["classe-s", "classe-v", "sprinter", "pmr"].map(async (v) => expectStatus(await availability(get(`mois=${month()}&vehicule=${v}`)), 200)));
      assert.equal(fetchMock.mock.callCount(), 1);
      mock.timers.tick(31_000);
      await expectStatus(await availability(get(`mois=${month()}&vehicule=pmr`)), 200);
      assert.equal(fetchMock.mock.callCount(), 2);
    } finally {
      mock.timers.reset();
    }
  });

  it("relit l'agenda juste après une demande enregistrée", async () => {
    google(busy());
    await availability(get(`mois=${month()}&vehicule=pmr`));
    google({ ok: true, reference: "BA-7K3QX" });
    await expectStatus(await reservation(post(booking())), 200);
    google(busy());
    fetchMock.mock.resetCalls();
    await expectStatus(await availability(get(`mois=${month()}&vehicule=pmr`)), 200);
    assert.equal(fetchMock.mock.callCount(), 1);
  });

  it("n'accepte que les paramètres du formulaire : les autres contourneraient le cache", async () => {
    google(busy());
    const q = `mois=${month()}&vehicule=pmr`;
    for (const extra of ["&x=1", "&relire=abc", "&relire=1234", "&relire=1&y=2"]) await expectStatus(await availability(get(q + extra)), 400);
    assert.equal(fetchMock.mock.callCount(), 0);
    await expectStatus(await availability(get(`${q}&relire=2`)), 200);
  });

  it("indique quand l'agenda n'est pas relié", async () => {
    delete process.env.GOOGLE_SCRIPT_URL;
    const response = await availability(get(`mois=${month()}&vehicule=pmr`));
    assert.equal(response.headers.get("cache-control"), "private, no-store");
    assert.deepEqual(await expectStatus(response, 200), { ok: true, configured: false, busy: [] });
  });

  it("refuse les paramètres faux et n'interroge pas l'agenda hors période", async () => {
    for (const q of ["", "mois=2027-13&vehicule=pmr", `mois=${month()}&vehicule=velo`]) await expectStatus(await availability(get(q)), 400);
    for (const m of ["2020-01", "2099-01"]) assert.deepEqual((await expectStatus(await availability(get(`mois=${m}&vehicule=pmr`)), 200)).busy, []);
    assert.equal(fetchMock.mock.callCount(), 0);
  });

  it("ne met pas une erreur en cache", async () => {
    for (const answer of ["<html>", busy({ pmr: [{ start: "x", end: "y" }] }), { ok: true, busy: [] }, { ok: true }]) {
      google(answer);
      const response = await availability(get(`mois=${month()}&vehicule=pmr`));
      assert.equal(response.headers.get("cache-control"), "private, no-store");
      await expectStatus(response, 502);
    }
  });
});

/** Bout en bout : routes du site → HTTP avec redirection 302 comme chez Google → vrai Code.gs. */
describe("chaîne complète avec Code.gs", () => {
  let server: Server;
  const gas = loadScript();
  gas.script.installer();

  before(async () => {
    const pending = new Map<string, string>();
    server = createServer((req, res) => {
      if (req.method === "GET") return void res.setHeader("content-type", "application/json").end(pending.get(req.url!));
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const url = `/echo/${pending.size}`;
        pending.set(url, gas.rawPost(body));
        res.writeHead(302, { location: url }).end();
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  });
  after(() => void server.close());

  it("réserve, bloque le créneau et reconnaît un renvoi", async () => {
    fetchMock.mock.restore();
    process.env.GOOGLE_SCRIPT_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/exec`;
    process.env.GOOGLE_SCRIPT_SECRET = gas.properties.get("SECRET");

    const first = await expectStatus(await reservation(post(booking())), 200);
    assert.equal(gas.calendar.events.length, 1);
    assert.equal(gas.calendar.events[0].getTag("reference"), first.reference);
    assert.deepEqual(await expectStatus(await reservation(post(booking())), 200), first);
    const corrected = await expectStatus(await reservation(post(booking({ message: "Avec un siège enfant" }))), 200);
    assert.equal(corrected.reference, first.reference);
    assert.equal(gas.calendar.events.length, 1);
    assert.equal((await expectStatus(await reservation(post(booking({ email: "luc@example.com" }))), 409)).code, "unavailable");

    const free = await expectStatus(await availability(get(`mois=${day(20).slice(0, 7)}&vehicule=classe-v`)), 200);
    assert.equal(free.busy.length, 1);
    assert.equal(free.busy[0].start, gas.calendar.events[0].start.toISOString());
    await expectStatus(await contact(post(message())), 200);
    assert.equal(gas.mails.length, 5);
  });
});
