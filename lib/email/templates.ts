import { formatDate, formatDuration, formatTime, nightNote, toZurich } from "@/components/booking/dates";
import { hoursOf, movedText } from "@/components/demande/text";
import type { TripType } from "@/lib/booking/config";
import { readBoard } from "@/lib/booking/board";
import { party } from "@/components/booking/draft";
import { flightRows } from "@/lib/booking/flights";
import { international, telLink } from "@/lib/booking/phone";
import { knownRoad, matchDestination } from "@/lib/booking/time";
import { vehicleById } from "@/lib/fleet";
import { localize, pick, type Lang } from "@/lib/i18n";
import { destinationsIn, origin, placeIn, type Destination } from "@/lib/routes";
import { site, telHref, whatsappHref } from "@/lib/site";
import {
  actions, caption, details, line, mailSiteUrl, paragraph, prose, quote, reachUs, remark, renderEmail, timetable, title, unlink,
  type Block, type Detail, type Picture, type Stop,
} from "./layout";
import type { AskedTime, ContactMail, Email, MailLeg, ReviewMail, TripMail } from "./types";

/**
 * Les onze e-mails du site. Fonctions pures : elles rendent un objet, un HTML et un texte, et n'envoient rien.
 * Ceux du client sont dans la langue de sa demande, ceux de l'entreprise en français.
 * Rien ici ne promet ce que l'entreprise n'a pas dit : ni prix, ni condition d'annulation, ni délai.
 */

const NB = "\u00A0";
const typeLabels: Record<TripType, string> = {
  "aller-simple": "Aller simple",
  "aller-retour": "Aller-retour",
  "mise-a-disposition": "Mise à disposition",
};
const englishTypes: Record<TripType, string> = { "aller-simple": "One way", "aller-retour": "Return trip", "mise-a-disposition": "Hire by the hour" };
const langOf = (o: { langue?: Lang }): Lang => o.langue ?? "fr";

/* ---------- Dates, toujours à l'heure suisse ---------- */

const swiss = (iso: string) => toZurich(Date.parse(iso));
const dayOf = (iso: string, lang: Lang = "fr") => formatDate(swiss(iso).date, lang);
const timeOf = (iso: string, lang: Lang = "fr") => formatTime(swiss(iso).time, lang);
/** « dans la nuit de vendredi à samedi » avant 5 h, comme dans le formulaire ; vide sinon. */
const nightOf = (iso: string, lang: Lang = "fr") => nightNote(swiss(iso).date, swiss(iso).time, lang);
const dayAndNight = (iso: string, lang: Lang = "fr") => [dayOf(iso, lang), nightOf(iso, lang)].filter(Boolean).join(", ");
/** L'objet se lit d'un coup d'œil : sans l'année, et avec des espaces ordinaires. */
const shortWhen = (iso: string, lang: Lang = "fr") => `${dayOf(iso, lang).replace(/ \d{4}$/, "")}, ${timeOf(iso, lang)}`.replace(/\u00A0/g, " ");
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/* ---------- Trajet ---------- */

const chartered = (t: TripMail) => t.type === "mise-a-disposition";
const first = (t: TripMail) => t.trajets[0];

/** Ce qu'un client a saisi, sans rien de cliquable. */
const safe = (s: string) => unlink(line(s));

/** Villes desservies : la recherche reconnaît « Genève » comme l'aéroport, le texte ne doit pas l'affirmer. */
const cities: Record<string, string> = { "geneve-aeroport": "Genève", "zurich-aeroport": "Zurich" };

type Road = { d: Destination; back: boolean; name: string };

function road(leg: MailLeg): Road | null {
  const d = matchDestination(leg.depart, leg.arrivee);
  if (!d) return null;
  return { d, back: matchDestination(origin.name, leg.arrivee) !== d, name: cities[d.id] ?? d.name };
}

/** L'image de tête, et la distance quand le site la connaît. Route inconnue : la crête du logo. */
function opening(leg: MailLeg, lang: Lang): { picture: Picture; legend: Block | null } {
  const say = pick(lang);
  const known = knownRoad(leg.depart, leg.arrivee);
  const legend = known ? caption(say(`${known.km}${NB}km de route, environ`, `${known.km}${NB}km by road, about`) + ` ${formatDuration(known.minutes)} ${say("sans trafic", "without traffic")}.`) : null;
  const r = road(leg);
  if (!r) return { picture: ridge, legend };
  const { d, back, name } = r;
  return {
    picture: { file: `${d.id}${back ? "-retour" : ""}.png`, height: 300, alt: `${site.name}. ${say(`Le profil d’altitude de la route ${back ? "depuis" : "vers"}`, `The altitude profile of the road ${back ? "from" : "to"}`)} ${placeIn(lang, name)}.` },
    legend,
  };
}
const ridge: Picture = { file: "crete.png", height: 300, alt: site.name };
const strip: Picture = { file: "bandeau.png", height: 104, alt: site.name };

const hours = (leg: MailLeg, lang: Lang) => `${hoursOf(leg)}${NB}${pick(lang)("heures", "hours")}`;

function stops(t: TripMail, legs: MailLeg[], value: (s: string) => string, lang: Lang, detail?: (leg: MailLeg) => string): Stop[] {
  const say = pick(lang);
  return legs.map((leg) => ({
    day: t.type === "aller-retour" ? `${leg.sens === "aller" ? say("Aller", "Outward") : say("Retour", "Return")}, ${dayAndNight(leg.debut, lang)}` : capital(dayAndNight(leg.debut, lang)),
    time: timeOf(leg.debut, lang),
    from: value(leg.depart),
    to: chartered(t) ? "" : value(leg.arrivee),
    detail: [chartered(t) ? `${say(typeLabels, englishTypes)[t.type]}, ${hours(leg, lang)}` : "", detail?.(leg)].filter(Boolean).join("\n") || undefined,
  }));
}


function tripDetails(t: TripMail, value: (s: string) => string, sens?: "aller" | "retour"): Detail[] {
  const lang = langOf(t);
  const say = pick(lang);
  return [
    { label: say("Programme", "Plan"), value: chartered(t) ? value(first(t).arrivee) : "" },
    { label: say("Véhicule", "Vehicle"), value: vehicleById(t.vehicule, lang).name },
    { label: say("Passagers", "Passengers"), value: party(t, lang, true) },
    ...flightRows(t, sens, lang).map((r) => ({ ...r, value: value(r.value) })),
    { label: say("Panneau", "Name board"), value: value(readBoard(t.message).panneau) },
    { label: say("Bagages", "Luggage"), value: value(t.bagages) },
  ];
}
/** Pour l'entreprise : les mêmes faits en moins de lignes, et le message du client dans le tableau. */
function denseDetails(t: TripMail): Detail[] {
  const { panneau, message } = readBoard(t.message);
  return [
    { label: "Programme", value: chartered(t) ? line(first(t).arrivee) : "" },
    { label: "Véhicule", value: `${vehicleById(t.vehicule).name}, ${party(t)}` },
    ...flightRows(t).map((r) => ({ ...r, value: line(r.value) })),
    { label: "Panneau", value: line(panneau) },
    { label: "Bagages", value: line(t.bagages) },
    { label: "Référence", value: `${line(t.reference)}, ${typeLabels[t.type].toLowerCase()}` },
    english(t),
    { label: "Message", value: prose(message) },
  ];
}
/** L'entreprise sait en quelle langue répondre ; rien à dire pour un client qui écrit en français. */
const english = (o: { langue?: Lang }): Detail => ({ label: "Langue", value: langOf(o) === "en" ? "Anglais" : "" });
const reference = (t: TripMail): Detail => ({ label: pick(langOf(t))("Référence", "Reference"), value: line(t.reference) });

/** Zermatt et Saas-Fee : la voiture s'arrête avant le village. À savoir avant de partir. */
function carFree(legs: MailLeg[], lang: Lang): Block | null {
  for (const leg of legs)
    for (const place of [leg.arrivee, leg.depart]) {
      const d = matchDestination(origin.name, place);
      if (d?.id !== "zermatt" && d?.id !== "saas-fee") continue;
      return remark(destinationsIn(lang).find((x) => x.id === d.id)!.note.replace(/(\d) minutes/, `$1${NB}minutes`));
    }
  return null;
}

const hello = (t: { nom: string; langue?: Lang }) => `${pick(langOf(t))("Bonjour", "Hello")} ${safe(t.nom)},`;
const about = (t: TripMail) =>
  pick(langOf(t))(`Bonjour, je vous écris au sujet du trajet ${line(t.reference)}.`, `Hello, I am writing about the ride ${line(t.reference)}.`);
const replyIn = (lang: Lang) => pick(lang)("Répondez à cet e-mail ou appelez-nous.", "Reply to this email or call us.");
const notYou = (lang: Lang) => remark(pick(lang)(`Ce n’était pas vous${NB}? Ignorez cet e-mail.`, "Wasn’t you? Please ignore this email."), 8);

/* ---------- Au client ---------- */

/** Adresse pas encore vérifiée : ni message libre recopié, ni lien venu du formulaire. */
export function demandeRecue(t: TripMail): Email {
  const lang = langOf(t);
  const say = pick(lang);
  const { picture, legend } = opening(first(t), lang);
  return renderEmail({
    lang,
    subject: `${say("Votre demande est bien arrivée", "Your request has arrived")} · ${shortWhen(first(t).debut, lang)}`,
    preview: say(`Rien n’est encore réservé${NB}: nous vous répondons avec le prix et la confirmation.`, "Nothing is booked yet: we reply with the price and the confirmation."),
    picture,
    blocks: [
      legend,
      title(say("Votre demande est bien arrivée", "Your request has arrived")),
      paragraph(`${hello(t)}\n${say(
        "Nous vérifions le trajet, puis nous vous répondons avec le prix et la confirmation. D’ici là, rien n’est réservé.",
        "We check the ride, then reply with the price and the confirmation. Until then, nothing is booked.",
      )}`),
      timetable(stops(t, t.trajets, safe, lang), 32, lang),
      details([...tripDetails(t, safe), reference(t)], { lang }),
      reachUs(`${say(`Une erreur, un changement${NB}?`, "A mistake, a change?")} ${replyIn(lang)}`, about(t), lang),
      notYou(lang),
    ],
  });
}

/** `demande` : les heures que le client avait choisies, si l'entreprise en a retenu d'autres. */
export function trajetConfirme(t: TripMail, o: { note: string; demande?: AskedTime[] }): Email {
  const lang = langOf(t);
  const say = pick(lang);
  const { picture, legend } = opening(first(t), lang);
  const changes = movedText(t, o.demande, lang);
  const ref = `${say("Référence", "Reference")} ${line(t.reference)}.`;
  return renderEmail({
    lang,
    subject: `${say("Votre trajet est confirmé", "Your ride is confirmed")} · ${shortWhen(first(t).debut, lang)}`,
    preview: changes || (chartered(t)
      ? `${say("Nous venons vous chercher à l’adresse indiquée.", "We pick you up at the address you gave us.")} ${ref}`
      : `${safe(first(t).depart)} → ${safe(first(t).arrivee)}. ${ref}`),
    picture,
    blocks: [
      legend,
      title(say("Votre trajet est confirmé", "Your ride is confirmed")),
      paragraph(`${hello(t)}\n${say("C’est réservé. Le trajet est joint à cet e-mail, pour votre agenda.", "It’s booked. The ride is attached to this email, for your calendar.")}`),
      changes ? paragraph(changes) : null,
      quote(o.note, site.name, lang),
      timetable(stops(t, t.trajets, safe, lang), 32, lang),
      details([...tripDetails(t, safe), reference(t)], { lang }),
      carFree(t.trajets, lang),
      reachUs(`${say(`Une question, un changement${NB}?`, "A question, a change?")} ${replyIn(lang)}`, about(t), lang),
    ],
  });
}

/** La réservation, déjà remplie avec le même trajet : il ne reste qu'à choisir un autre jour. */
function again(t: TripMail): string {
  const leg = first(t);
  const { depart, arrivee } = leg;
  const q = new URLSearchParams({ type: t.type, depart, arrivee, passagers: String(t.passagers), vehicule: t.vehicule });
  if (t.fauteuils) q.set("fauteuils", String(t.fauteuils));
  if (!arrivee) q.delete("arrivee");
  if (chartered(t)) q.set("dureeHeures", String(hoursOf(leg)));
  return `${mailSiteUrl()}${localize(langOf(t), `/reservation?${q}`)}`;
}

export function trajetIndisponible(t: TripMail, o: { note: string }): Email {
  const lang = langOf(t);
  const say = pick(lang);
  const { picture } = opening(first(t), lang);
  return renderEmail({
    lang,
    subject: `${say("Nous ne sommes pas disponibles", "We are not available")} · ${shortWhen(first(t).debut, lang)}`,
    preview: say(
      `Votre demande ${line(t.reference)} n’est pas réservée. Une autre date est peut-être possible.`,
      `Your request ${line(t.reference)} is not booked. Another date may be possible.`,
    ),
    picture,
    blocks: [
      title(say("Nous ne sommes pas disponibles pour ce trajet", "We are not available for this ride")),
      paragraph(`${hello(t)}\n${say(
        "Nous ne pouvons pas assurer ce trajet, et nous en sommes désolés. Rien n’est réservé.",
        "We are sorry, we cannot take you on this ride. Nothing is booked.",
      )}`),
      quote(o.note, site.name, lang),
      timetable(stops(t, t.trajets, safe, lang), 32, lang),
      details([reference(t)], { lang }),
      paragraph(`${say(`Une autre date vous conviendrait${NB}?`, "Would another date suit you?")} ${replyIn(lang)}`, 28),
      actions([
        { href: again(t), label: say("Choisir une autre date", "Choose another date"), main: true },
        { href: telHref, label: say("Appeler", "Call") },
        { href: whatsappHref(about(t)), label: "WhatsApp" },
      ], 18, lang),
    ],
  });
}

export function rappelVeille(t: TripMail, o: { sens: "aller" | "retour"; note: string }): Email {
  const lang = langOf(t);
  const say = pick(lang);
  const leg = t.trajets.find((l) => l.sens === o.sens) ?? first(t);
  const { picture, legend } = opening(leg, lang);
  const time = timeOf(leg.debut, lang);
  // Écrit la veille à 18 h : avant 5 h, « demain » se lirait comme la nuit suivante.
  const night = nightOf(leg.debut, lang);
  const when = night ? say("Cette nuit", "Tonight") : say("Demain", "Tomorrow");
  const what = t.type === "aller-retour"
    ? say(`Votre ${o.sens} avec chauffeur`, `Your ${o.sens === "aller" ? "outward" : "return"} ride`)
    : say("Votre trajet avec chauffeur", "Your chauffeur ride");
  const day = dayOf(leg.debut, lang);
  return renderEmail({
    lang,
    subject: `${when} ${say("à", "at")} ${time.replace(/\u00A0/g, " ")} · ${what.toLowerCase()}`,
    preview: `${capital(dayAndNight(leg.debut, lang))}. ${say(`Rendez-vous${NB}:`, "Meeting point:")} ${safe(leg.depart)}.`,
    picture,
    blocks: [
      legend,
      title(`${when}, ${time}`, "large"),
      paragraph(`${hello(t)}\n${say(
        `${what} est prévu ${night ? `${night}, le` : "demain,"} ${day}. Voici l’essentiel.`,
        `${what} is ${night ? `in ${night},` : "tomorrow,"} ${day}. Here is what you need.`,
      )}`),
      quote(o.note, site.name, lang),
      details([
        { label: say("Rendez-vous", "Meeting point"), value: safe(leg.depart), big: true },
        { label: say("Arrivée", "Destination"), value: chartered(t) ? "" : safe(leg.arrivee), big: true },
        { label: say("Durée", "Duration"), value: chartered(t) ? hours(leg, lang) : "" },
        ...tripDetails(t, safe, leg.sens),
        reference(t),
      ], { top: 32, strong: true, lang }),
      carFree([leg], lang),
      reachUs(say(`Un retard, un empêchement${NB}? Appelez-nous, c’est le plus rapide.`, "Running late, or can’t make it? Call us, it’s the quickest way."), about(t), lang),
    ],
  });
}

/** Le lendemain du dernier trajet, à chaque client confirmé : ni tri, ni cadeau en échange, Google interdit les deux. */
export function demandeAvis(t: TripMail): Email {
  const lang = langOf(t);
  const say = pick(lang);
  return renderEmail({
    lang,
    subject: say(`Comment s’est passé votre trajet${NB}?`, "How was your ride?"),
    preview: say("Quelques mots suffisent.", "A few words are enough."),
    picture: opening(t.trajets.at(-1)!, lang).picture,
    blocks: [
      title(say(`Comment s’est passé votre trajet${NB}?`, "How was your ride?")),
      paragraph(`${hello(t)}\n${say(
        "Merci d’avoir voyagé avec nous. Donnez-nous votre avis, quel qu’il soit. Quelques mots suffisent, et ils aident ceux qui cherchent un chauffeur.",
        "Thank you for travelling with us. Tell us what you thought, good or bad. A few words are enough, and they help people looking for a chauffeur.",
      )}`),
      actions([{ href: `${mailSiteUrl()}${localize(lang, `/avis?trajet=${encodeURIComponent(line(t.reference))}`)}`, label: say("Donner mon avis", "Leave a review"), main: true }], 28, lang),
      details([reference(t)], { top: 28, lang }),
      reachUs(`${say(`Un objet oublié, une question${NB}?`, "Left something behind, or have a question?")} ${replyIn(lang)}`, about(t), lang),
    ],
  });
}

export function trajetAnnule(t: TripMail, o: { note: string }): Email {
  const lang = langOf(t);
  const say = pick(lang);
  const { picture } = opening(first(t), lang);
  return renderEmail({
    lang,
    subject: `${say("Votre trajet est annulé", "Your ride is cancelled")} · ${shortWhen(first(t).debut, lang)}`,
    preview: say(`Référence ${line(t.reference)}. Pensez à le retirer de votre agenda.`, `Reference ${line(t.reference)}. Remember to remove it from your calendar.`),
    picture,
    blocks: [
      title(say("Votre trajet est annulé", "Your ride is cancelled")),
      paragraph(`${hello(t)}\n${say(
        "Le trajet ci-dessous n’aura pas lieu. Pensez à le retirer de votre agenda si vous l’y aviez noté.",
        "The ride below will not take place. Remember to remove it from your calendar if you had added it.",
      )}`),
      quote(o.note, site.name, lang),
      timetable(stops(t, t.trajets, safe, lang), 32, lang),
      details([reference(t)], { lang }),
      reachUs(`${say(`Une question, ou un autre trajet à prévoir${NB}?`, "A question, or another ride to plan?")} ${replyIn(lang)}`, about(t), lang),
    ],
  });
}

export function messageRecu(c: ContactMail): Email {
  const lang = langOf(c);
  const say = pick(lang);
  return renderEmail({
    lang,
    subject: say("Nous avons bien reçu votre message", "We have received your message"),
    preview: say("Nous le lisons et nous vous répondons par e-mail ou par téléphone.", "We will read it and reply by email or by phone."),
    picture: ridge,
    blocks: [
      title(say("Votre message est bien arrivé", "Your message has arrived")),
      paragraph(`${hello(c)}\n${say(
        "Merci de nous avoir écrit. Nous lisons votre message et nous vous répondons par e-mail ou par téléphone.",
        "Thank you for writing to us. We will read your message and reply by email or by phone.",
      )}`),
      reachUs(
        `${say(`Quelque chose à ajouter${NB}?`, "Something to add?")} ${replyIn(lang)}`,
        say("Bonjour, je vous ai écrit depuis votre site.", "Hello, I wrote to you from your website."),
        lang,
      ),
      notYou(lang),
    ],
  });
}

/* ---------- À l'entreprise ---------- */

function clientDetails(c: { nom: string; email: string; telephone: string }, words: string, subject: string): Detail[] {
  const phone = line(c.telephone);
  const mail = line(c.email);
  const intl = international(phone);
  const wa = intl && `https://wa.me/${intl}?text=${encodeURIComponent(words)}`;
  return [
    {
      label: "Client",
      value: line(c.nom),
      links: [
        { href: telLink(phone), label: phone },
        ...(wa ? [{ href: wa, label: "WhatsApp", plain: `WhatsApp\u00A0: https://wa.me/${intl}` }] : []),
        { href: mailto(mail, subject), label: mail },
      ],
    },
  ];
}
const mailto = (to: string, subject: string) => `mailto:${encodeURIComponent(to).replace(/%40/g, "@")}?subject=${encodeURIComponent(subject)}`;

/** Ce que l'entreprise écrira au client, déjà commencé dans sa langue. */
const companyWords = (t: TripMail) =>
  pick(langOf(t))(`Bonjour, ici ${site.name}, au sujet de votre trajet ${line(t.reference)}.`, `Hello, this is ${site.name}, about your ride ${line(t.reference)}.`);
const companySubject = (t: TripMail) => {
  const lang = langOf(t);
  return `${pick(lang)("Votre trajet du", "Your ride on")} ${dayOf(first(t).debut, lang)} · ${line(t.reference)}`;
};
const shortName = (nom: string) => line(nom).slice(0, 50);

/** Sous les lieux : la distance connue. Près de Granges, elle se compte depuis Granges et le dit. */
function forDriver(leg: MailLeg): string {
  const known = knownRoad(leg.depart, leg.arrivee);
  const far = known ?? road(leg)?.d;
  return far ? `${known ? "" : `Depuis ${origin.name}${NB}: `}${far.km}${NB}km, environ ${formatDuration(far.minutes)}` : "";
}

/** `corrected` : le client a renvoyé la même demande, corrigée, avant la réponse. */
export function nouvelleDemande(t: TripMail, o: { lien: string; agenda: boolean; corrected?: boolean }): Email {
  return renderEmail({
    internal: true,
    subject: `${o.corrected ? "Corrigée, à" : "À"} confirmer · ${shortWhen(first(t).debut)} · ${shortName(t.nom)} · ${line(t.reference)}`,
    preview: `${typeLabels[t.type]}, ${party(t)}, ${vehicleById(t.vehicule).name}. ${line(first(t).depart)}${chartered(t) ? "" : ` → ${line(first(t).arrivee)}`}.`,
    picture: strip,
    blocks: [
      title(o.corrected ? "Demande corrigée" : "Nouvelle demande", "compact"),
      paragraph(o.corrected ? "Le client a corrigé sa demande. Répondez depuis cet e-mail\u00A0: il remplace le précédent."
        : o.agenda ? "Elle est notée dans l’agenda, à confirmer." : `Elle n’est pas dans l’agenda${NB}: pensez à l’y noter.`, 6),
      timetable(stops(t, t.trajets, line, "fr", forDriver), 20),
      actions([{ href: o.lien, label: "Confirmer ou décliner", main: true }], 0),
      details([...clientDetails(t, companyWords(t), companySubject(t)), ...denseDetails(t)], { top: 8, dense: true }),
      remark("En répondant, vous pouvez ajouter un mot pour le client, par exemple le prix ou le nom du chauffeur."),
    ],
  });
}

export function confirmationEntreprise(t: TripMail, o: { lien: string; rappel: string | null }): Email {
  return renderEmail({
    internal: true,
    subject: `Confirmé · ${shortWhen(first(t).debut)} · ${shortName(t.nom)} · ${line(t.reference)}`,
    preview: o.rappel ? `Rappel au client${NB}: ${dayOf(o.rappel)} à ${timeOf(o.rappel)}.` : "Aucun rappel automatique n’est prévu pour ce trajet.",
    picture: strip,
    blocks: [
      title("Trajet confirmé", "compact"),
      paragraph("Le client est prévenu. Gardez cet e-mail pour pouvoir annuler.", 6),
      timetable(stops(t, t.trajets, line, "fr", forDriver), 20),
      details([
        ...clientDetails(t, companyWords(t), companySubject(t)),
        { label: "Rappel", value: o.rappel ? `Prévu ${dayOf(o.rappel)} à ${timeOf(o.rappel)}` : "Aucun rappel automatique" },
        ...denseDetails(t),
      ], { dense: true }),
      actions([{ href: o.lien, label: "Ouvrir ou annuler le trajet", main: true }], 20),
      remark("Si vous annulez, le client reçoit un e-mail et le rappel n’est pas envoyé.", 0),
    ],
  });
}

export function nouveauMessage(c: ContactMail): Email {
  const say = pick(langOf(c));
  const subject = `${say("Votre message à", "Your message to")} ${site.name}`;
  return renderEmail({
    internal: true,
    subject: `Message du site · ${shortName(c.nom)}`,
    preview: line(c.message).slice(0, 140),
    picture: strip,
    blocks: [
      title("Un message du site", "compact"),
      quote(prose(c.message), line(c.nom)),
      details([
        ...clientDetails(c, say(`Bonjour, ici ${site.name}. Vous nous avez écrit depuis notre site.`, `Hello, this is ${site.name}. You wrote to us from our website.`), subject),
        english(c),
      ], { top: 28 }),
      actions([{ href: mailto(line(c.email), subject), label: "Répondre par e-mail", main: true }]),
    ],
  });
}

export function nouvelAvis(a: ReviewMail): Email {
  const subject = `${pick(langOf(a))("Votre avis sur", "Your review of")} ${site.name}`;
  return renderEmail({
    internal: true,
    subject: `Avis du site · ${a.note} sur 5 · ${shortName(a.nom)}`,
    preview: line(a.avis).slice(0, 140),
    picture: strip,
    blocks: [
      title("Un nouvel avis", "compact"),
      quote(prose(a.avis), line(a.nom)),
      details([
        { label: "Note", value: `${a.note} sur 5` },
        { label: "Trajet", value: line(a.trajet) },
        { label: "Référence", value: line(a.reference) },
        { label: "E-mail", value: line(a.email) },
        english(a),
      ], { top: 28 }),
      actions([{ href: mailto(line(a.email), subject), label: "Répondre par e-mail", main: true }]),
      remark("Pour le faire paraître, transférez cet e-mail à la personne qui s’occupe du site. L’avis paraît mot pour mot, avec sa note et le prénom seul."),
    ],
  });
}
