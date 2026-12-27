import { formatDate, formatDuration, formatTime, nightNote, toZurich } from "@/components/booking/dates";
import { hoursOf, movedTimes } from "@/components/demande/text";
import type { TripType } from "@/lib/booking/config";
import { readBoard } from "@/lib/booking/board";
import { flightRows } from "@/lib/booking/flights";
import { international, telLink } from "@/lib/booking/phone";
import { knownRoad, matchDestination } from "@/lib/booking/time";
import { vehicleById } from "@/lib/fleet";
import { origin, type Destination } from "@/lib/routes";
import { site, telHref, whatsappHref } from "@/lib/site";
import {
  actions, caption, details, line, mailSiteUrl, paragraph, prose, quote, reachUs, remark, renderEmail, timetable, title, unlink,
  type Block, type Detail, type Picture, type Stop,
} from "./layout";
import type { AskedTime, ContactMail, Email, MailLeg, TripMail } from "./types";

/**
 * Les neuf e-mails du site. Fonctions pures : elles rendent un objet, un HTML et un texte, et n'envoient rien.
 * Rien ici ne promet ce que l'entreprise n'a pas dit : ni prix, ni condition d'annulation, ni délai.
 */

const NB = "\u00A0";
const typeLabels: Record<TripType, string> = {
  "aller-simple": "Aller simple",
  "aller-retour": "Aller-retour",
  "mise-a-disposition": "Mise à disposition",
};

/* ---------- Dates, toujours à l'heure suisse ---------- */

const swiss = (iso: string) => toZurich(Date.parse(iso));
const dayOf = (iso: string) => formatDate(swiss(iso).date);
const timeOf = (iso: string) => formatTime(swiss(iso).time);
/** « dans la nuit de vendredi à samedi » avant 5 h, comme dans le formulaire ; vide sinon. */
const nightOf = (iso: string) => nightNote(swiss(iso).date, swiss(iso).time);
const dayAndNight = (iso: string) => [dayOf(iso), nightOf(iso)].filter(Boolean).join(", ");
/** L'objet se lit d'un coup d'œil : sans l'année, et avec des espaces ordinaires. */
const shortWhen = (iso: string) => `${dayOf(iso).replace(/ \d{4}$/, "")}, ${timeOf(iso)}`.replace(/\u00A0/g, " ");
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
function opening(leg: MailLeg): { picture: Picture; legend: Block | null } {
  const known = knownRoad(leg.depart, leg.arrivee);
  const legend = known ? caption(`${known.km}${NB}km de route, environ ${formatDuration(known.minutes)} sans trafic.`) : null;
  const r = road(leg);
  if (!r) return { picture: ridge, legend };
  const { d, back, name } = r;
  return {
    picture: { file: `${d.id}${back ? "-retour" : ""}.png`, height: 300, alt: `${site.name}. Le profil d’altitude de la route ${back ? "depuis" : "vers"} ${name}.` },
    legend,
  };
}
const ridge: Picture = { file: "crete.png", height: 300, alt: site.name };
const strip: Picture = { file: "bandeau.png", height: 104, alt: site.name };

const hours = (leg: MailLeg) => `${hoursOf(leg)}${NB}heures`;

function stops(t: TripMail, legs: MailLeg[], value: (s: string) => string, detail?: (leg: MailLeg) => string): Stop[] {
  return legs.map((leg) => ({
    day: t.type === "aller-retour" ? `${leg.sens === "aller" ? "Aller" : "Retour"}, ${dayAndNight(leg.debut)}` : capital(dayAndNight(leg.debut)),
    time: timeOf(leg.debut),
    from: value(leg.depart),
    to: chartered(t) ? "" : value(leg.arrivee),
    detail: [chartered(t) ? `${typeLabels[t.type]}, ${hours(leg)}` : "", detail?.(leg)].filter(Boolean).join("\n") || undefined,
  }));
}

const party = (t: TripMail) =>
  `${t.passagers}${NB}passager${t.passagers > 1 ? "s" : ""}${t.fauteuils ? `, dont ${t.fauteuils} en fauteuil roulant` : ""}`;
const people = (t: TripMail) => `${t.passagers}${t.fauteuils ? `, dont ${t.fauteuils} en fauteuil roulant` : ""}`;

function tripDetails(t: TripMail, value: (s: string) => string, sens?: "aller" | "retour"): Detail[] {
  return [
    { label: "Programme", value: chartered(t) ? value(first(t).arrivee) : "" },
    { label: "Véhicule", value: vehicleById(t.vehicule).name },
    { label: "Passagers", value: people(t) },
    ...flightRows(t, sens).map((r) => ({ ...r, value: value(r.value) })),
    { label: "Panneau", value: value(readBoard(t.message).panneau) },
    { label: "Bagages", value: value(t.bagages) },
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
    { label: "Message", value: prose(message) },
  ];
}
const reference = (t: TripMail): Detail => ({ label: "Référence", value: line(t.reference) });

/** Zermatt et Saas-Fee : la voiture s'arrête avant le village. À savoir avant de partir. */
function carFree(legs: MailLeg[]): Block | null {
  for (const leg of legs)
    for (const place of [leg.arrivee, leg.depart]) {
      const d = matchDestination(origin.name, place);
      if (d?.id === "zermatt" || d?.id === "saas-fee") return remark(d.note.replace(/(\d) minutes/, `$1${NB}minutes`));
    }
  return null;
}

const hello = (t: { nom: string }) => `Bonjour ${safe(t.nom)},`;
const about = (t: TripMail) => `Bonjour, je vous écris au sujet du trajet ${line(t.reference)}.`;
const reply = "Répondez à cet e-mail ou appelez-nous.";

/* ---------- Au client ---------- */

/** Adresse pas encore vérifiée : ni message libre recopié, ni lien venu du formulaire. */
export function demandeRecue(t: TripMail): Email {
  const { picture, legend } = opening(first(t));
  return renderEmail({
    subject: `Votre demande est bien arrivée · ${shortWhen(first(t).debut)}`,
    preview: `Rien n’est encore réservé${NB}: nous vous répondons avec le prix et la confirmation.`,
    picture,
    blocks: [
      legend,
      title("Votre demande est bien arrivée"),
      paragraph(`${hello(t)}\nNous vérifions le trajet, puis nous vous répondons avec le prix et la confirmation. D’ici là, rien n’est réservé.`),
      timetable(stops(t, t.trajets, safe)),
      details([...tripDetails(t, safe), reference(t)]),
      reachUs(`Une erreur, un changement${NB}? ${reply}`, about(t)),
      remark(`Ce n’était pas vous${NB}? Ignorez cet e-mail.`, 8),
    ],
  });
}

/** `demande` : les heures que le client avait choisies, si l'entreprise en a retenu d'autres. */
export function trajetConfirme(t: TripMail, o: { note: string; demande?: AskedTime[] }): Email {
  const { picture, legend } = opening(first(t));
  const changes = movedTimes(t, o.demande).map(({ which, text }) => `L’heure${which && ` ${which}`} a changé${NB}: ${text}.`).join("\n");
  return renderEmail({
    subject: `Votre trajet est confirmé · ${shortWhen(first(t).debut)}`,
    preview: changes || (chartered(t)
      ? `Nous venons vous chercher à l’adresse indiquée. Référence ${line(t.reference)}.`
      : `${safe(first(t).depart)} → ${safe(first(t).arrivee)}. Référence ${line(t.reference)}.`),
    picture,
    blocks: [
      legend,
      title("Votre trajet est confirmé"),
      paragraph(`${hello(t)}\nC’est réservé. Le trajet est joint à cet e-mail, pour votre agenda.`),
      changes ? paragraph(changes) : null,
      quote(o.note, site.name),
      timetable(stops(t, t.trajets, safe)),
      details([...tripDetails(t, safe), reference(t)]),
      carFree(t.trajets),
      reachUs(`Une question, un changement${NB}? ${reply}`, about(t)),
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
  return `${mailSiteUrl()}/reservation?${q}`;
}

export function trajetIndisponible(t: TripMail, o: { note: string }): Email {
  const { picture } = opening(first(t));
  const words = `Une autre date vous conviendrait${NB}? ${reply}`;
  return renderEmail({
    subject: `Nous ne sommes pas disponibles · ${shortWhen(first(t).debut)}`,
    preview: `Votre demande ${line(t.reference)} n’est pas réservée. Une autre date est peut-être possible.`,
    picture,
    blocks: [
      title("Nous ne sommes pas disponibles pour ce trajet"),
      paragraph(`${hello(t)}\nNous ne pouvons pas assurer ce trajet, et nous en sommes désolés. Rien n’est réservé.`),
      quote(o.note, site.name),
      timetable(stops(t, t.trajets, safe)),
      details([reference(t)]),
      paragraph(words, 28),
      actions([
        { href: again(t), label: "Choisir une autre date", main: true },
        { href: telHref, label: "Appeler" },
        { href: whatsappHref(about(t)), label: "WhatsApp" },
      ], 18),
    ],
  });
}

export function rappelVeille(t: TripMail, o: { sens: "aller" | "retour"; note: string }): Email {
  const leg = t.trajets.find((l) => l.sens === o.sens) ?? first(t);
  const { picture, legend } = opening(leg);
  const time = timeOf(leg.debut);
  // Écrit la veille à 18 h : avant 5 h, « demain » se lirait comme la nuit suivante.
  const night = nightOf(leg.debut);
  const when = night ? "Cette nuit" : "Demain";
  const what = t.type === "aller-retour" ? `Votre ${o.sens} avec chauffeur` : "Votre trajet avec chauffeur";
  return renderEmail({
    subject: `${when} à ${time.replace(/\u00A0/g, " ")} · ${what.toLowerCase()}`,
    preview: `${capital(dayAndNight(leg.debut))}. Rendez-vous${NB}: ${safe(leg.depart)}.`,
    picture,
    blocks: [
      legend,
      title(`${when}, ${time}`, "large"),
      paragraph(`${hello(t)}\n${what} est prévu ${night ? `${night}, le` : "demain,"} ${dayOf(leg.debut)}. Voici l’essentiel.`),
      quote(o.note, site.name),
      details([
        { label: "Rendez-vous", value: safe(leg.depart), big: true },
        { label: "Arrivée", value: chartered(t) ? "" : safe(leg.arrivee), big: true },
        { label: "Durée", value: chartered(t) ? hours(leg) : "" },
        ...tripDetails(t, safe, leg.sens),
        reference(t),
      ], { top: 32, strong: true }),
      carFree([leg]),
      reachUs(`Un retard, un empêchement${NB}? Appelez-nous, c’est le plus rapide.`, about(t)),
    ],
  });
}

export function trajetAnnule(t: TripMail, o: { note: string }): Email {
  const { picture } = opening(first(t));
  return renderEmail({
    subject: `Votre trajet est annulé · ${shortWhen(first(t).debut)}`,
    preview: `Référence ${line(t.reference)}. Pensez à le retirer de votre agenda.`,
    picture,
    blocks: [
      title("Votre trajet est annulé"),
      paragraph(`${hello(t)}\nLe trajet ci-dessous n’aura pas lieu. Pensez à le retirer de votre agenda si vous l’y aviez noté.`),
      quote(o.note, site.name),
      timetable(stops(t, t.trajets, safe)),
      details([reference(t)]),
      reachUs(`Une question, ou un autre trajet à prévoir${NB}? ${reply}`, about(t)),
    ],
  });
}

export function messageRecu(c: ContactMail): Email {
  return renderEmail({
    subject: "Nous avons bien reçu votre message",
    preview: "Nous le lisons et nous vous répondons par e-mail ou par téléphone.",
    picture: ridge,
    blocks: [
      title("Votre message est bien arrivé"),
      paragraph(`${hello(c)}\nMerci de nous avoir écrit. Nous lisons votre message et nous vous répondons par e-mail ou par téléphone.`),
      reachUs(`Quelque chose à ajouter${NB}? ${reply}`, "Bonjour, je vous ai écrit depuis votre site."),
      remark(`Ce n’était pas vous${NB}? Ignorez cet e-mail.`, 8),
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

const companyWords = (t: TripMail) => `Bonjour, ici ${site.name}, au sujet de votre trajet ${line(t.reference)}.`;
const companySubject = (t: TripMail) => `Votre trajet du ${dayOf(first(t).debut)} · ${line(t.reference)}`;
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
      timetable(stops(t, t.trajets, line, forDriver), 20),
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
      timetable(stops(t, t.trajets, line, forDriver), 20),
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
  const subject = `Votre message à ${site.name}`;
  return renderEmail({
    internal: true,
    subject: `Message du site · ${shortName(c.nom)}`,
    preview: line(c.message).slice(0, 140),
    picture: strip,
    blocks: [
      title("Un message du site", "compact"),
      quote(prose(c.message), line(c.nom)),
      details(clientDetails(c, `Bonjour, ici ${site.name}. Vous nous avez écrit depuis notre site.`, subject), { top: 28 }),
      actions([{ href: mailto(line(c.email), subject), label: "Répondre par e-mail", main: true }]),
    ],
  });
}
