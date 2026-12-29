import "./helpers/server-only";
import assert from "node:assert/strict";
import { createServer, type Server } from "node:http";
import type { AddressInfo } from "node:net";
import { after, before, beforeEach, describe, it, mock } from "node:test";
import { eveningBefore, morningAfter, zurichToUtc } from "@/lib/booking/time";
import type { TripMail } from "@/lib/email/types";
import { loadScript } from "./helpers/apps-script";
import { FakeResend } from "./helpers/resend";

type Handler = (request: Request) => Promise<Response>;
let reservation: Handler;
let contact: Handler;
let demande: Handler;
let avis: Handler;
let tokens: typeof import("@/lib/email/token");
let mailer: typeof import("@/lib/email/resend");

const resend = new FakeResend();
const HOST = "blackalps.vercel.app";
const COMPANY = "info@blackalpstransport.com";
let apiUrl = "";
let logs: string[] = [];
let ip = 0;
let visitor = 0;

const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
/** Une adresse par essai : les gardes en mémoire durent autant que le serveur. */
let client = "";
const booking = (over: object = {}) => ({
  type: "aller-simple", depart: "Granges", arrivee: "Genève", date: day(20), heure: "10:00", vehicule: "classe-v",
  passagers: 4, nom: "Anne Rey", email: client, telephone: "+41 79 000 00 00", message: "Siège enfant", ...over,
});
const roundTrip = (over: object = {}) => booking({ type: "aller-retour", retourDate: day(22), retourHeure: "18:00", ...over });

const post = (body: unknown, headers: Record<string, string> = {}) =>
  new Request(`https://${HOST}/api/test`, {
    method: "POST",
    headers: { host: HOST, origin: `https://${HOST}`, "content-type": "application/json", "x-forwarded-for": `10.1.${ip >> 8}.${++ip % 256}`, ...headers },
    body: JSON.stringify(body),
  });
async function expectStatus(response: Response, status: number) {
  const body = await response.json();
  assert.equal(response.status, status, JSON.stringify(body));
  assert.equal(response.headers.get("cache-control"), "private, no-store");
  return body;
}
const act = async (jeton: string, action: string, status = 200, note?: string, vu?: string[]) =>
  expectStatus(await demande(post({ jeton, action, note, vu })), status);
/** Le jeton du dernier lien envoyé à l'entreprise. */
const link = () => /https:\/\/[^\s"]+\/demande#([\w-]+)/.exec(resend.to(COMPANY).at(-1)!.text)!;
const book = async (over: object = {}) => {
  const body = await expectStatus(await reservation(post(booking(over))), 200);
  return { ...body, jeton: link()[1] } as { reference: string; emailSent: boolean; jeton: string };
};

before(async () => {
  apiUrl = await resend.start();
  reservation = (await import("@/app/api/reservation/route")).POST;
  contact = (await import("@/app/api/contact/route")).POST;
  demande = (await import("@/app/api/demande/route")).POST;
  avis = (await import("@/app/api/avis/route")).POST;
  tokens = await import("@/lib/email/token");
  mailer = await import("@/lib/email/resend");
  for (const level of ["error", "warn"] as const) mock.method(console, level, (...args: unknown[]) => void logs.push(args.join(" ")));
});
beforeEach(() => {
  resend.reset();
  logs = [];
  client = `anne${++visitor}@example.com`;
  process.env.RESEND_API_KEY = "re_cle_de_test";
  process.env.RESEND_API_URL = apiUrl;
  process.env.VERCEL_PROJECT_PRODUCTION_URL = HOST;
  for (const name of ["RESEND_FROM", "RESEND_TO", "GOOGLE_SCRIPT_URL", "GOOGLE_SCRIPT_SECRET"]) delete process.env[name];
});
after(() => {
  resend.stop();
  mock.restoreAll();
});

describe("envoi par Resend", () => {
  const email = { subject: "Objet\nBcc: x", html: "<p>Secret</p>", text: "Secret" };
  const send = () => mailer.sendEmail({ to: client, replyTo: COMPANY, email }, { key: `essai/${client}`, label: "essai" });

  it("envoie la clé, l'expéditeur et la réponse à la bonne adresse", async () => {
    assert.deepEqual(await send(), { ok: true, id: "mail-1" });
    assert.equal(resend.authorization, "Bearer re_cle_de_test");
    const [mail] = resend.mails;
    assert.equal(mail.from, "Black Alps Transport <reservation@blackalpstransport.com>");
    assert.deepEqual([mail.to, mail.reply_to, mail.subject, mail.key], [[client], COMPANY, "Objet Bcc: x", `essai/${client}`]);
  });

  it("réessaie une seule fois après une panne, avec la même clé", async () => {
    for (const failure of [{ status: 500, name: "application_error" }, { status: 429, name: "rate_limit_exceeded" }, { status: 409, name: "concurrent_idempotent_requests" }, "coupure"] as const) {
      resend.reset();
      resend.failures = [failure];
      assert.equal((await send()).ok, true, JSON.stringify(failure));
      assert.equal(resend.calls.length, 2);
      assert.equal(resend.mails.length, 1);
    }
    resend.reset();
    resend.failures = [{ status: 503, name: "service_unavailable" }, { status: 503, name: "service_unavailable" }];
    assert.deepEqual(await send(), { ok: false, error: "unavailable" });
    assert.equal(resend.calls.length, 2);
  });

  it("n'insiste pas quand cela ne sert à rien, et n'écrit ni adresse, ni contenu, ni clé dans les journaux", async () => {
    for (const [failure, error] of [
      [{ status: 422, name: "validation_error" }, "refused"], [{ status: 401, name: "restricted_api_key" }, "restricted"],
      [{ status: 429, name: "daily_quota_exceeded" }, "quota"], [{ status: 409, name: "invalid_idempotent_request" }, "already_sent"],
    ] as const) {
      resend.reset();
      resend.failures = [failure];
      assert.deepEqual(await send(), { ok: false, error });
      assert.equal(resend.calls.length, 1);
    }
    assert.equal(logs.length, 3);
    assert.doesNotMatch(logs.join("\n"), /anne|Secret|re_cle/);
  });

  it("n'écoute l'adresse d'essai que hors production et sur cette machine", async () => {
    const calls: string[] = [];
    const spy = mock.method(globalThis, "fetch", async (url: string) => (calls.push(String(url)), Response.json({ id: "x" })));
    const env = process.env as Record<string, string | undefined>;
    const before = env.NODE_ENV;
    try {
      process.env.RESEND_API_URL = "https://pirate.example";
      await send();
      process.env.RESEND_API_URL = apiUrl;
      env.NODE_ENV = "production";
      await send();
    } finally {
      if (before === undefined) delete env.NODE_ENV;
      else env.NODE_ENV = before;
      spy.mock.restore();
    }
    assert.deepEqual(calls, ["https://api.resend.com/emails", "https://api.resend.com/emails"]);
  });
});

describe("jeton", () => {
  const trip: TripMail = {
    reference: "BA-7K3QX", type: "aller-simple", vehicule: "classe-v", passagers: 4, fauteuils: 0, bagages: "", vol: "", nom: "Zoé 🏔️ Rey",
    email: "zoe@example.com", telephone: "+41 79 000 00 00", message: "é".repeat(1000),
    trajets: [{ sens: "aller", debut: "2027-03-20T09:00:00.000Z", fin: "2027-03-20T11:00:00.000Z", depart: "Granges", arrivee: "Genève" }],
  };
  const base = { etat: "attente" as const, rappels: [], cree: 1, trip };
  const now = Date.parse("2027-03-01T00:00:00Z");

  it("rend la demande intacte, courte et illisible", () => {
    const jeton = tokens.sealToken(base)!;
    const opened = tokens.openToken(jeton, now);
    assert.ok(opened.ok);
    assert.deepEqual(opened.token.trip, trip);
    const both = tokens.openToken(tokens.sealToken({ ...base, trip: { ...trip, volRetour: "LX 2" } })!, now);
    assert.ok(both.ok && both.token.trip.volRetour === "LX 2");
    assert.match(jeton, /^[\w-]+$/);
    assert.ok(jeton.length < 600, String(jeton.length));
    assert.notEqual(jeton, tokens.sealToken(base));
  });

  it("refuse toute modification, une autre clé ou un texte quelconque", () => {
    const jeton = tokens.sealToken(base)!;
    for (let i = 0; i < jeton.length; i += 7) {
      const changed = jeton.slice(0, i) + (jeton[i] === "A" ? "B" : "A") + jeton.slice(i + 1);
      assert.deepEqual(tokens.openToken(changed, now), { ok: false, code: "invalid" }, String(i));
    }
    for (const wrong of ["", "x", jeton.slice(0, -4), `${jeton}AAAA`, "A".repeat(200), `${jeton}=`]) assert.equal(tokens.openToken(wrong, now).ok, false);
    process.env.RESEND_API_KEY = "re_autre";
    assert.deepEqual(tokens.openToken(jeton, now), { ok: false, code: "invalid" });
    delete process.env.RESEND_API_KEY;
    assert.deepEqual(tokens.openToken(jeton, now), { ok: false, code: "not_configured" });
    assert.equal(tokens.sealToken(base), null);
  });

  it("expire trois jours après le trajet", () => {
    const jeton = tokens.sealToken(base)!;
    assert.equal(tokens.openToken(jeton, Date.parse("2027-03-23T10:59:00Z")).ok, true);
    assert.deepEqual(tokens.openToken(jeton, Date.parse("2027-03-23T11:00:00Z")), { ok: false, code: "expired" });
  });
});

it("la veille à 18:00, heure suisse, y compris autour du changement d'heure", () => {
  const eve = (iso: string) => eveningBefore(new Date(iso))!.toISOString();
  assert.equal(eve("2027-01-20T07:00:00Z"), "2027-01-19T17:00:00.000Z");
  assert.equal(eve("2027-07-20T07:00:00Z"), "2027-07-19T16:00:00.000Z");
  assert.equal(eve("2027-03-28T08:00:00Z"), "2027-03-27T17:00:00.000Z");
  assert.equal(eve("2027-03-29T08:00:00Z"), "2027-03-28T16:00:00.000Z");
  assert.equal(eve("2026-12-31T23:30:00Z"), "2026-12-31T17:00:00.000Z", "00:30 le 1er janvier en Suisse");
});

describe("demande avec Resend seul", () => {
  it("prévient l'entreprise avec un lien privé, puis le client", async () => {
    const body = await book();
    assert.equal(body.emailSent, true);
    assert.deepEqual(resend.mails.map((m) => [m.to[0], m.reply_to]), [[COMPANY, client], [client, COMPANY]]);
    assert.ok(link()[0].startsWith(`https://${HOST}/demande#`));
    assert.ok(!resend.mails[1].text.includes("/demande#"), "le client ne reçoit pas le lien de réponse");
    const read = await act(body.jeton, "lire");
    assert.deepEqual([read.etat, read.trip.reference, read.trip.email, read.trip.message], ["attente", body.reference, client, "Siège enfant"]);
    assert.equal(resend.mails.length, 2, "ouvrir le lien n'envoie rien");
  });

  it("respecte RESEND_TO et RESEND_FROM", async () => {
    process.env.RESEND_TO = "essai@example.com";
    process.env.RESEND_FROM = "Black Alps <onboarding@resend.dev>";
    await expectStatus(await reservation(post(booking())), 200);
    assert.deepEqual(resend.mails.map((m) => m.to[0]), ["essai@example.com", client]);
    assert.equal(resend.mails[0].from, "Black Alps <onboarding@resend.dev>");
    assert.equal(resend.mails[1].reply_to, COMPANY);
  });

  it("une demande renvoyée garde sa référence et ne double pas les e-mails", async () => {
    const first = await book();
    const again = await expectStatus(await reservation(post(booking())), 200);
    assert.deepEqual([again.reference, again.emailSent], [first.reference, true]);
    assert.equal(resend.mails.length, 2);
    assert.equal((await act(first.jeton, "lire")).etat, "attente");
    const corrected = await expectStatus(await reservation(post(booking({ message: "Deux sièges" }))), 200);
    assert.equal(corrected.reference, first.reference);
    assert.equal(resend.mails.length, 4, "la correction arrive");
  });

  it("renvoyée après un refus, elle arrive de nouveau et attend sa propre réponse", async () => {
    mock.timers.enable({ apis: ["Date"], now: Date.now() });
    try {
      const first = await book();
      await act(first.jeton, "refuser");
      mock.timers.tick(15 * 60_000);
      const again = await book();
      assert.equal(again.reference, first.reference);
      assert.equal(resend.to(COMPANY).length, 2, "l'entreprise la reçoit");
      assert.notEqual(again.jeton, first.jeton);
      assert.equal((await act(again.jeton, "lire")).etat, "attente");
      const res = await act(again.jeton, "confirmer");
      assert.deepEqual([res.etat, res.emailClient, res.deja], ["confirme", true, undefined]);
      assert.match(resend.to(client).findLast((m) => !m.scheduled_at)!.subject, /confirmé/);
      assert.equal((await act(first.jeton, "lire")).etat, "refuse", "l'ancien lien garde sa réponse");
    } finally {
      mock.timers.reset();
    }
  });

  it("renvoyée dans les dix minutes, même de part et d'autre d'une tranche d'horloge, elle n'arrive qu'une fois", async () => {
    const slot = Math.ceil(Date.now() / 600_000) * 600_000;
    mock.timers.enable({ apis: ["Date"], now: slot - 5_000 });
    try {
      await book();
      mock.timers.tick(10_000);
      await book();
      assert.equal(resend.mails.length, 2);
      mock.timers.tick(10 * 60_000);
      await book();
      assert.equal(resend.mails.length, 4, "plus tard, elle arrive de nouveau");
    } finally {
      mock.timers.reset();
    }
  });

  it("corrigée puis remise comme avant : le dernier e-mail dit ce que le client veut", async () => {
    for (const passagers of [4, 5, 4]) await book({ passagers });
    const mails = resend.to(COMPANY).map((m) => /(\d)\spassagers/.exec(m.text)![1]);
    assert.deepEqual(mails, ["4", "5", "4"]);
  });

  it("montre le nom du panneau à part dans l'e-mail à l'entreprise", async () => {
    await book({ message: "Panneau\u00A0: M. & Mme Rey\n\nSiège enfant" });
    const [company, copy] = resend.mails;
    assert.match(company.html, /M\. &amp; Mme Rey/);
    assert.match(company.text.replace(/\u00A0/g, " "), /Panneau : M\. & Mme Rey/);
    assert.ok(company.text.includes("Siège enfant") && !copy.text.includes("Siège enfant"));
  });

  it("échoue si l'entreprise n'est pas prévenue, sans écrire au client", async () => {
    resend.refused.add(COMPANY);
    const body = await expectStatus(await reservation(post(booking())), 502);
    assert.equal(body.code, "error");
    assert.equal(resend.mails.length, 0);
    assert.doesNotMatch(logs.join("\n"), /anne|Rey/);
  });

  it("signale une copie qui n'est pas partie", async () => {
    resend.refused.add(client);
    assert.equal((await book()).emailSent, false);
    assert.match(logs.join("\n"), /copie au client non envoyée/);
  });

  it("limite les copies à une même adresse, jamais celles de l'entreprise", async () => {
    for (let i = 0; i < 7; i++) await expectStatus(await reservation(post(booking({ date: day(20 + i) }))), 200);
    assert.equal(resend.to(COMPANY).length, 7);
    assert.equal(resend.to(client).length, 5);
  });

  it("n'envoie jamais l'entreprise vers une adresse inconnue", async () => {
    const forged = { host: "pirate.example", origin: "https://pirate.example" };
    await expectStatus(await reservation(post(booking(), forged)), 200);
    assert.ok(link()[0].startsWith(`https://${HOST}/demande#`));
  });
});

describe("réponse de l'entreprise", () => {
  it("confirme : e-mail avec le fichier d'agenda, rappel la veille, lien d'annulation", async () => {
    const { jeton, reference } = await book();
    const res = await act(jeton, "confirmer", 200, "CHF 420. Votre chauffeur : Marc\r\nÀ bientôt");
    const eve = zurichToUtc(day(19), "18:00")!.toISOString();
    assert.deepEqual([res.etat, res.emailClient, res.rappel, res.agenda, res.deja], ["confirme", true, eve, null, undefined]);

    const [confirmation, reminder] = resend.to(client).slice(1);
    assert.ok(confirmation.text.includes("CHF 420"));
    const ics = Buffer.from(confirmation.attachments![0].content, "base64").toString("utf8").replace(/\r\n /g, "");
    assert.match(confirmation.attachments![0].filename, /\.ics$/);
    assert.match(ics, /STATUS:CONFIRMED/);
    const stamp = zurichToUtc(day(20), "10:00")!.toISOString().replace(/[-:]|\.\d{3}/g, "");
    assert.ok(ics.includes(`DTSTART:${stamp}\r\n`) && ics.includes(`UID:${stamp}-aller-classe-v@blackalpstransport.com\r\n`), ics);
    assert.ok(ics.includes(reference));
    assert.deepEqual([reminder.scheduled_at, reminder.attachments], [eve, undefined]);

    assert.equal(resend.to(COMPANY).length, 2);
    assert.equal(link()[1], res.jeton);
    const read = await act(res.jeton, "lire");
    assert.deepEqual([read.etat, read.rappel], ["confirme", eve]);
  });

  it("un rappel par trajet, seulement s'il tombe dans les trente jours", async () => {
    const { jeton } = await book(roundTrip({ date: day(28), retourDate: day(40) }));
    const res = await act(jeton, "confirmer");
    assert.equal(res.rappel, zurichToUtc(day(27), "18:00")!.toISOString());
    assert.equal(resend.mails.filter((m) => m.scheduled_at).length, 1);

    const far = await book({ date: day(60), email: `loin${client}` });
    assert.equal((await act(far.jeton, "confirmer")).rappel, null);
  });

  it("demande son avis à chaque client, une fois, le lendemain du dernier trajet", async () => {
    const { jeton, reference } = await book(roundTrip());
    const res = await act(jeton, "confirmer");
    const asks = resend.to(client).filter((m) => /Comment s’est passé/.test(m.subject));
    assert.deepEqual(asks.map((m) => m.scheduled_at), [zurichToUtc(day(23), "10:00")!.toISOString()]);
    assert.ok(asks[0].text.includes(`https://${HOST}/avis?trajet=${reference}`));
    assert.equal(res.rappel, zurichToUtc(day(19), "18:00")!.toISOString(), "l'entreprise ne voit que le rappel");
    assert.equal((await act(res.jeton, "lire")).rappel, res.rappel);

    // Rappel trop proche pour partir, demande d'avis programmée : l'entreprise lit qu'il n'y a pas de rappel.
    mock.timers.enable({ apis: ["Date"], now: zurichToUtc(day(24), "19:00")! });
    try {
      const soon = await book({ date: day(1), email: `demain${client}` });
      const late = await act(soon.jeton, "confirmer");
      assert.deepEqual([late.rappel, (await act(late.jeton, "lire")).rappel], [null, null]);
      assert.equal(resend.to(`demain${client}`).filter((m) => m.scheduled_at).length, 1);
    } finally {
      mock.timers.reset();
    }
  });

  it("deux clics n'envoient qu'une fois, même avec un autre mot ou une autre réponse", async () => {
    const { jeton } = await book();
    const both = await Promise.all([act(jeton, "confirmer", 200, "CHF 420"), act(jeton, "confirmer", 200, "CHF 420")]);
    for (const r of both) assert.equal(r.etat, "confirme");
    const count = resend.mails.length;
    assert.equal(count, 6);
    for (const [action, note] of [["confirmer", "CHF 420"], ["confirmer", "CHF 500"], ["refuser", ""]]) {
      const again = await act(jeton, action, 200, note);
      assert.deepEqual([again.etat, again.deja, again.emailClient], ["confirme", true, undefined]);
      assert.ok(again.jeton, "le lien d'annulation reste à portée");
    }
    assert.equal(resend.mails.length, count);
  });

  it("ailleurs, la clé d'envoi suffit : 409 sans second e-mail", async () => {
    const { jeton } = await book();
    // Une autre instance du serveur a déjà répondu : seule Resend le sait.
    resend.failures = [{ status: 409, name: "invalid_idempotent_request" }];
    const res = await act(jeton, "refuser", 409);
    assert.match(res.message, /déjà répondu/);
    assert.equal(resend.mails.length, 2);
  });

  it("refuse la demande", async () => {
    const { jeton } = await book();
    const res = await act(jeton, "refuser", 200, "Complet ce jour-là");
    assert.deepEqual([res.etat, res.emailClient, res.agenda], ["refuse", true, null]);
    assert.ok(resend.to(client).at(-1)!.text.includes("Complet ce jour-là"));
    assert.equal(resend.mails.length, 3);
    assert.equal((await act(jeton, "confirmer")).etat, "refuse");
  });

  it("le lien rouvert montre la réponse donnée, pas l'état du jour où il est parti", async () => {
    const { jeton } = await book();
    const confirmed = await act(jeton, "confirmer");
    const first = await act(jeton, "lire");
    assert.deepEqual([first.etat, first.annulable, first.jeton, first.rappel], ["confirme", true, confirmed.jeton, confirmed.rappel]);
    assert.deepEqual([(await act(confirmed.jeton, "lire")).etat, confirmed.annulable], ["confirme", true]);
    await act(confirmed.jeton, "annuler");
    for (const link of [jeton, confirmed.jeton]) {
      const read = await act(link, "lire");
      assert.deepEqual([read.etat, read.annulable, read.jeton], ["annule", undefined, undefined]);
    }
    const other = await book({ date: day(25) });
    await act(other.jeton, "refuser");
    assert.equal((await act(other.jeton, "lire")).etat, "refuse");
  });

  it("confirmer la version corrigée remplace les rappels de la première", async () => {
    const first = await book();
    await act(first.jeton, "confirmer");
    const second = await book({ message: "Deux sièges" });
    assert.equal((await act(second.jeton, "confirmer")).etat, "confirme");
    const reminders = resend.mails.filter((m) => m.scheduled_at);
    assert.deepEqual(reminders.map((m) => m.canceled === true), [true, true, false, false], "un seul rappel et une seule demande d'avis arriveront");
  });

  it("ne confirme pas un trajet déjà passé", async () => {
    const { jeton } = await book();
    mock.timers.enable({ apis: ["Date"], now: Date.now() + 21 * 86_400_000 });
    try {
      for (const action of ["confirmer", "refuser"]) {
        const res = await act(jeton, action, 410);
        assert.match(res.message, /déjà passé\u00A0: le client n’a pas été prévenu/);
      }
      assert.equal((await act(jeton, "lire")).etat, "attente", "la demande reste lisible trois jours");
    } finally {
      mock.timers.reset();
    }
    assert.equal(resend.mails.length, 2);
  });

  it("annule : les rappels d'abord, puis le client, une seule fois", async () => {
    const { jeton } = await book(roundTrip());
    const confirmed = await act(jeton, "confirmer");
    const reminders = resend.mails.filter((m) => m.scheduled_at);
    assert.equal(reminders.length, 3, "deux rappels et la demande d'avis");
    const res = await act(confirmed.jeton, "annuler", 200, "Panne");
    assert.deepEqual([res.etat, res.emailClient, res.rappel, res.agenda], ["annule", true, null, null]);
    assert.ok(reminders.every((m) => m.canceled));
    const count = resend.mails.length;
    const again = await act(confirmed.jeton, "annuler");
    assert.deepEqual([again.etat, again.deja, again.rappel], ["annule", true, null]);
    assert.equal(resend.mails.length, count);
  });

  it("n'annule pas un trajet qui a déjà eu lieu", async () => {
    const { jeton } = await book();
    const confirmed = await act(jeton, "confirmer");
    const count = resend.mails.length;
    mock.timers.enable({ apis: ["Date"], now: Date.now() + 21 * 86_400_000 });
    try {
      assert.match((await act(confirmed.jeton, "annuler", 410)).message, /déjà passé/);
      assert.equal(resend.mails.length, count);
    } finally {
      mock.timers.reset();
    }
  });

  it("dit quand la clé ne permet pas d'annuler le rappel", async () => {
    const { jeton } = await book();
    const confirmed = await act(jeton, "confirmer");
    resend.sendingOnly = true;
    const res = await act(confirmed.jeton, "annuler");
    assert.deepEqual([res.etat, res.emailClient, res.rappel], ["annule", true, confirmed.rappel]);
    assert.match(logs.join("\n"), /Full access/);
  });

  it("ne change rien si l'e-mail au client échoue, et laisse réessayer", async () => {
    const { jeton } = await book();
    resend.refused.add(client);
    assert.equal((await act(jeton, "confirmer", 502)).code, "error");
    assert.equal(resend.mails.length, 2);
    resend.refused.clear();
    assert.equal((await act(jeton, "confirmer")).emailClient, true);
  });

  it("n'annule pas avec le premier lien", async () => {
    const { jeton } = await book();
    assert.match((await act(jeton, "annuler", 409)).message, /après votre confirmation/);
    assert.equal(resend.mails.length, 2);
  });

  it("refuse les jetons faux, les corps mal formés et les autres origines", async () => {
    const { jeton } = await book();
    assert.equal((await act("n'importe quoi", "confirmer", 400)).code, "invalid");
    assert.equal((await act(jeton, "supprimer", 400)).code, "invalid");
    assert.match((await act(jeton, "refuser", 400, "x".repeat(1001))).message, /trop long/);
    await expectStatus(await demande(post({ jeton, action: "confirmer" }, { origin: "https://pirate.example" })), 403);
    await expectStatus(await demande(post({ jeton, action: "lire" }, { "content-type": "text/plain" })), 415);
    await expectStatus(await demande(post({ jeton: "x".repeat(20_000), action: "lire" })), 413);
    mock.timers.enable({ apis: ["Date"], now: Date.now() + 40 * 86_400_000 });
    try {
      assert.equal((await act(jeton, "lire", 410)).code, "expired");
    } finally {
      mock.timers.reset();
    }
    delete process.env.RESEND_API_KEY;
    assert.equal((await act(jeton, "lire", 503)).code, "not_configured");
    assert.equal(resend.mails.length, 2);
  });

  it("limite les essais répétés, et n'expose aucun GET", async () => {
    const same = { "x-forwarded-for": "203.0.113.50" };
    let last = 0;
    for (let i = 0; i < 41; i++) last = (await demande(post({ jeton: "x", action: "lire" }, same))).status;
    assert.equal(last, 429);
    assert.deepEqual(Object.keys(await import("@/app/api/demande/route")).filter((k) => /^[A-Z]+$/.test(k)), ["POST"]);
  });
});

it("le lendemain à 10:00, heure suisse", () => {
  const next = (iso: string) => morningAfter(new Date(iso))!.toISOString();
  assert.equal(next("2027-01-20T07:00:00Z"), "2027-01-21T09:00:00.000Z");
  assert.equal(next("2027-03-27T18:00:00Z"), "2027-03-28T08:00:00.000Z");
  assert.equal(next("2026-12-31T23:30:00Z"), "2027-01-02T09:00:00.000Z", "00:30 le 1er janvier en Suisse");
});

describe("avis d'un client", () => {
  const review = (over: object = {}) => ({ note: 2, avis: "Un peu de retard.\nChauffeur aimable.", nom: "Anne Rey", email: client, trajet: "Zermatt", reference: "BA-7K3QX", ...over });
  it("arrive à l'entreprise tel quel, quelle que soit la note, sans doublon ni e-mail au client", async () => {
    for (const note of [1, 1, 5]) assert.deepEqual(await expectStatus(await avis(post(review({ note }))), 200), { ok: true });
    assert.deepEqual(resend.mails.map((m) => [m.to[0], m.reply_to, m.subject]), [1, 5].map((n) => [COMPANY, client, `Avis du site · ${n} sur 5 · Anne Rey`]));
    for (const part of ["Un peu de retard.\nChauffeur aimable.", "Zermatt", "BA-7K3QX"]) assert.ok(resend.mails[0].text.includes(part), part);
    assert.ok(!resend.mails[0].text.includes("Langue"));
  });
  it("refuse une note fausse, un texte vide, un robot et une autre origine", async () => {
    const { fields } = await expectStatus(await avis(post(review({ note: 0, avis: "" }))), 400);
    assert.deepEqual(fields, { note: "Choisissez une note.", avis: "Écrivez quelques mots sur votre trajet." });
    for (const over of [{ note: 6 }, { note: 4.5 }, { note: "5" }, { reference: "<b>" }]) await expectStatus(await avis(post(review(over))), 400);
    await expectStatus(await avis(post(review({ ba_controle: "x" }))), 400);
    await expectStatus(await avis(post(review(), { origin: "https://pirate.example" })), 403);
    assert.equal(resend.mails.length, 0);
  });
  it("dit quand il n'est pas parti, et limite les envois répétés", async () => {
    resend.refused.add(COMPANY);
    assert.equal((await expectStatus(await avis(post(review())), 502)).code, "error");
    delete process.env.RESEND_API_KEY;
    assert.equal((await expectStatus(await avis(post(review())), 503)).code, "not_configured");
    const same = { "x-forwarded-for": "203.0.113.77" };
    let last = 0;
    for (let i = 0; i < 4; i++) last = (await avis(post(review(), same))).status;
    assert.equal(last, 429);
  });
});

describe("contact avec Resend", () => {
  const message = (over: object = {}) => ({ nom: "Anne Rey", email: client, telephone: "079\u2011000 00 00", message: "Bonjour à vous", ...over });
  it("prévient l'entreprise, puis le client, sans doublon", async () => {
    for (let i = 0; i < 2; i++) assert.deepEqual(await expectStatus(await contact(post(message())), 200), { ok: true });
    assert.deepEqual(resend.mails.map((m) => [m.to[0], m.reply_to]), [[COMPANY, client], [client, COMPANY]]);
    assert.ok(resend.mails[0].html.includes("079-000 00 00"));
  });
  it("échoue si l'entreprise n'est pas prévenue", async () => {
    resend.refused.add(COMPANY);
    assert.equal((await expectStatus(await contact(post(message())), 502)).code, "error");
    assert.equal(resend.mails.length, 0);
  });
});

/** Les deux reliés : vrai Code.gs derrière un petit serveur, faux Resend. */
describe("agenda et Resend", () => {
  let server: Server;
  let gas: ReturnType<typeof loadScript>;
  let down = false;
  /** Google fait le travail, mais sa réponse se perd. */
  let lost = false;
  before(async () => {
    server = createServer((req, res) => {
      let body = "";
      req.on("data", (chunk) => (body += chunk));
      req.on("end", () => {
        const answer = down ? "<html>" : gas.rawPost(body);
        res.end(lost ? "<html>" : answer);
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  });
  beforeEach(() => {
    down = lost = false;
    gas = loadScript();
    gas.script.installer();
    process.env.GOOGLE_SCRIPT_URL = `http://127.0.0.1:${(server.address() as AddressInfo).port}/exec`;
    process.env.GOOGLE_SCRIPT_SECRET = gas.properties.get("SECRET");
  });
  after(() => void server.close());

  it("si Resend refuse un avis, il passe par la boîte Gmail", async () => {
    resend.refused.add(COMPANY);
    await expectStatus(await avis(post({ note: 4, avis: "Très bon trajet.", nom: "Anne Rey", email: client })), 200);
    assert.equal(gas.mails.length, 1);
    assert.match(JSON.stringify(gas.mails[0]), /4 sur 5[\s\S]*Très bon trajet\./);
  });

  it("l'agenda décide, Resend écrit, le script n'envoie rien", async () => {
    const first = await book();
    assert.equal(gas.calendar.events[0].getTag("reference"), first.reference);
    assert.equal(gas.mails.length, 0);
    assert.equal(resend.mails.length, 2);
    assert.equal((await expectStatus(await reservation(post(booking({ email: `autre${client}` }))), 409)).code, "unavailable");
    assert.equal(resend.mails.length, 2, "un conflit n'envoie rien");
  });

  it("suit la réponse dans l'agenda, qui empêche aussi un second envoi", async () => {
    const { jeton } = await book();
    const confirmed = await act(jeton, "confirmer");
    assert.equal(confirmed.agenda, true);
    assert.match(gas.calendar.events[0].title, /^CONFIRMÉ/);
    assert.equal((await act(confirmed.jeton, "annuler")).agenda, true);
    assert.equal(gas.calendar.events[0].free, true);

    const other = await book({ date: day(25) });
    gas.post("statut", { reference: other.reference, statut: "refuse" });
    const count = resend.mails.length;
    const late = await act(other.jeton, "confirmer");
    assert.deepEqual([late.etat, late.deja], ["refuse", true]);
    assert.equal(resend.mails.length, count);
  });

  it("sans la mémoire de l'instance, l'agenda dit encore la réponse donnée", async () => {
    const { jeton, reference } = await book();
    gas.post("statut", { reference, statut: "confirme" });
    const read = await act(jeton, "lire");
    assert.deepEqual([read.etat, read.annulable, read.jeton], ["confirme", false, undefined]);
    gas.post("statut", { reference, statut: "annule" });
    assert.equal((await act(jeton, "lire")).etat, "annule");
  });

  it("une demande corrigée remplace la précédente : l'ancien lien ne peut plus répondre", async () => {
    const first = await book();
    assert.match(resend.to(COMPANY)[0].subject, /^À confirmer/);
    const second = await book({ message: "Deux sièges enfant", passagers: 5 });
    assert.equal(second.reference, first.reference);
    const [, company] = resend.to(COMPANY);
    assert.match(company.subject, /^Corrigée, à confirmer/);
    assert.ok(company.html.includes("Deux sièges enfant"));

    assert.deepEqual([(await act(first.jeton, "lire")).corrigee, (await act(second.jeton, "lire")).corrigee], [true, undefined]);
    for (const action of ["confirmer", "refuser"]) assert.equal((await act(first.jeton, action, 409)).code, "corrected");
    assert.equal(resend.to(client).length, 2, "aucune réponse n'est partie");
    assert.equal((await act(second.jeton, "confirmer")).trip.passagers, 5);
    const old = await act(first.jeton, "lire");
    assert.deepEqual([old.etat, old.corrigee], ["confirme", undefined]);
  });

  it("corrigée puis remise comme avant : l'entreprise la reçoit, et peut répondre depuis ce dernier e-mail", async () => {
    await book();
    await book({ passagers: 5 });
    const last = await book();
    const subjects = resend.to(COMPANY).map((m) => m.subject.split(" · ")[0]);
    assert.deepEqual(subjects, ["À confirmer", "Corrigée, à confirmer", "Corrigée, à confirmer"]);
    assert.deepEqual([(await act(last.jeton, "lire")).corrigee, (await act(last.jeton, "confirmer")).trip.passagers], [undefined, 4]);
  });

  it("correction enregistrée, réponse de Google perdue : le renvoi l'annonce comme corrigée", async () => {
    await book();
    lost = true;
    assert.match((await expectStatus(await reservation(post(booking({ message: "Deux valises" }))), 502)).message, /sans risque de doublon/);
    lost = false;
    await book({ message: "Deux valises" });
    assert.equal(resend.to(COMPANY).length, 2);
    assert.match(resend.to(COMPANY)[1].subject, /^Corrigée, à confirmer/);
  });

  it("agenda occupé par un autre envoi : le client est invité à renvoyer, pas à appeler", async () => {
    gas.state.lockFree = false;
    assert.match((await expectStatus(await reservation(post(booking())), 502)).message, /renvoyer la même demande sans risque de doublon/);
  });

  it("un trajet confirmé ne se change plus depuis le formulaire", async () => {
    const { jeton } = await book();
    await act(jeton, "confirmer");
    const count = resend.mails.length;
    assert.match((await expectStatus(await reservation(post(booking())), 409)).message, /déjà confirmé/, "même renvoyé à l'identique");
    const res = await expectStatus(await reservation(post(booking({ message: "Autre chose" }))), 409);
    assert.match(res.message, /déjà confirmé/);
    assert.equal(resend.mails.length, count);
    assert.ok(gas.calendar.events[0].description.includes("Siège enfant"));
  });

  it("événement déplacé avant la réponse : le client reçoit partout l'heure de l'agenda", async () => {
    const { jeton } = await book();
    const asked = zurichToUtc(day(20), "10:00")!;
    const [ev] = gas.calendar.events;
    const start = zurichToUtc(day(20), "11:30")!;
    ev.end = new Date(+ev.end + (+start - +ev.start));
    ev.start = start;

    const read = await act(jeton, "lire");
    assert.deepEqual([read.trip.trajets[0].debut, read.demande], [start.toISOString(), [{ sens: "aller", debut: asked.toISOString() }]]);
    const res = await act(jeton, "confirmer");
    assert.equal(res.trip.trajets[0].debut, start.toISOString());

    const [confirmation, reminder] = resend.to(client).slice(1);
    const plain = (s: string) => s.replace(/\u00A0/g, " ");
    assert.match(plain(confirmation.subject), /11 h 30/);
    assert.match(plain(confirmation.text), /L’heure a changé : 11 h 30, au lieu de 10 h/);
    const ics = Buffer.from(confirmation.attachments![0].content, "base64").toString("utf8");
    const stamp = (d: Date) => d.toISOString().replace(/[-:]|\.\d{3}/g, "");
    assert.ok(ics.includes(`DTSTART:${stamp(start)}`), ics);
    assert.ok(ics.includes(`UID:${stamp(asked)}-aller-classe-v@`), "il remplace le fichier « à confirmer », fait à l'heure demandée");
    assert.match(plain(reminder.text), /11 h 30/);
    assert.equal((await act(jeton, "confirmer")).trip.trajets[0].debut, start.toISOString(), "un second clic montre la même heure");
    assert.equal((await act(res.jeton, "lire")).trip.trajets[0].debut, start.toISOString());
  });

  it("ne confirme pas une heure que la page n'a pas montrée", async () => {
    const { jeton } = await book();
    const asked = zurichToUtc(day(20), "10:00")!.toISOString();
    const [ev] = gas.calendar.events;
    [ev.start, ev.end] = [new Date(+ev.start + 90 * 60_000), new Date(+ev.end + 90 * 60_000)];
    const moved = ev.start.toISOString();
    const res = await act(jeton, "confirmer", 200, "CHF 420", [asked]);
    assert.deepEqual([res.etat, res.trip.trajets[0].debut, res.demande, res.emailClient], ["attente", moved, [{ sens: "aller", debut: asked }], undefined]);
    assert.equal(resend.mails.length, 2, "rien n'est parti");
    // Heure montrée, puis agenda en panne : on ne revient pas à l'ancienne heure sans le dire.
    down = true;
    await act(jeton, "confirmer", 502, "", [moved]);
    down = false;
    assert.equal((await act(jeton, "confirmer", 200, "", [moved])).emailClient, true);
  });

  it("événement déplacé puis refusé : le client lit l'heure qu'il a demandée", async () => {
    const { jeton } = await book();
    const [ev] = gas.calendar.events;
    [ev.start, ev.end] = [new Date(+ev.start + 90 * 60_000), new Date(+ev.end + 90 * 60_000)];
    await act(jeton, "refuser");
    assert.match(resend.to(client).at(-1)!.text.replace(/\u00A0/g, " "), /10 h/);
    assert.doesNotMatch(resend.to(client).at(-1)!.text.replace(/\u00A0/g, " "), /11 h 30/);
  });

  it("aller-retour corrigé en aller simple : le retour quitte l'agenda", async () => {
    await book(roundTrip());
    assert.equal(gas.calendar.events.length, 2);
    await book();
    assert.deepEqual(gas.calendar.events.map((e) => e.getTag("trajet")), ["aller"]);
  });

  it("un agenda en panne n'empêche pas l'e-mail au client", async () => {
    const { jeton } = await book();
    down = true;
    assert.equal((await act(jeton, "lire")).etat, "attente", "la demande s'ouvre quand même");
    const res = await act(jeton, "confirmer");
    assert.deepEqual([res.emailClient, res.agenda], [true, false]);
    assert.equal((await expectStatus(await reservation(post(booking({ date: day(26) }))), 502)).code, "error");
  });

  it("si Resend refuse, la demande reste dans l'agenda et Gmail prévient l'entreprise", async () => {
    resend.refused.add(COMPANY);
    const body = await expectStatus(await reservation(post(booking())), 200);
    assert.equal(body.emailSent, true);
    assert.equal(gas.calendar.events.length, 1);
    assert.equal(gas.mails.length, 1);
    assert.deepEqual([gas.mails[0].to, gas.mails[0].replyTo], ["patron@gmail.com", client]);
    assert.ok(gas.mails[0].body.includes(body.reference));
    await expectStatus(await contact(post({ nom: "Anne", email: client, telephone: "0790000000", message: "Bonjour" })), 200);
    assert.equal(gas.mails.length, 2);
  });
});
