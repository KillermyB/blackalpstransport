/**
 * Black Alps Transport : liaison entre le site et Google Agenda.
 *
 * Marche à suivre : docs/CONFIGURATION-AGENDA.md
 * 1. Exécuter « installer » une fois, puis copier le secret affiché.
 * 2. Déployer en application Web (exécuter en tant que moi, accès : tout le monde).
 *
 * L'adresse de l'application est publique, mais rien ne répond sans le secret,
 * et aucune réponse ne contient les coordonnées d'un client.
 */

const NOM_AGENDA = 'Black Alps · Réservations';
const FUSEAU = 'Europe/Zurich';
const ENTREPRISE = 'Black Alps Transport';
const EMAIL_ENTREPRISE = 'info@blackalpstransport.com';
const TELEPHONE_ENTREPRISE = '079 268 02 03';
const VEHICULES = ['classe-s', 'classe-v', 'sprinter', 'pmr'];
const TYPES = {
  'aller-simple': 'Aller simple',
  'aller-retour': 'Aller-retour',
  'mise-a-disposition': 'Mise à disposition',
};
/** Pour la copie au client qui a réservé depuis le site en anglais. Tout le reste est en français. */
const VEHICULES_EN = { 'classe-s': 'Mercedes S-Class', 'classe-v': 'Mercedes V-Class', sprinter: 'Mercedes Sprinter', pmr: 'Adapted Sprinter' };
const JOUR_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
/** Trajet à vide le plus long accepté, en minutes. */
const MARGE_MAX = 6 * 60;
/** Copies envoyées à une même adresse de client en six heures. */
const COPIES_MAX = 5;
/** Demandes à venir et sans réponse acceptées pour une même adresse de client. */
const ATTENTE_MAX = 5;
/** E-mails du jour gardés pour prévenir l'entreprise : en dessous, le client ne reçoit plus de copie. */
const QUOTA_RESERVE = 30;
/** Début des titres de l'agenda, selon la réponse donnée depuis le site. */
const TITRES = { attente: 'À CONFIRMER', confirme: 'CONFIRMÉ', refuse: 'ANNULÉ', annule: 'ANNULÉ' };

/* ------------------------------------------------------------------ */
/* À exécuter à la main                                                */
/* ------------------------------------------------------------------ */

/** À exécuter une fois. La relancer ne crée pas de second agenda et ne change pas le secret. */
function installer() {
  // Redemande les autorisations si une case a été laissée vide à l'écran de Google.
  if (typeof ScriptApp !== 'undefined' && typeof ScriptApp.requireAllScopes === 'function') {
    ScriptApp.requireAllScopes(ScriptApp.AuthMode.FULL);
  }
  const proprietes = PropertiesService.getScriptProperties();

  let agenda = agendaEnregistre_();
  if (!agenda) {
    agenda =
      CalendarApp.getOwnedCalendarsByName(NOM_AGENDA)[0] ||
      CalendarApp.createCalendar(NOM_AGENDA, {
        summary: 'Demandes reçues par le site. Un événement ajouté à la main bloque tous les véhicules.',
        timeZone: FUSEAU,
      });
    proprietes.setProperty('AGENDA_ID', agenda.getId());
  }

  let secret = proprietes.getProperty('SECRET');
  if (!secret) {
    secret = genererSecret_();
    proprietes.setProperty('SECRET', secret);
  }
  afficherSecret_('Installation terminée. Agenda : ' + agenda.getName(), secret);
}

/** Remplace le secret. Le site ne répondra plus tant que Vercel n'a pas la nouvelle valeur. */
function nouveauSecret() {
  const secret = genererSecret_();
  PropertiesService.getScriptProperties().setProperty('SECRET', secret);
  afficherSecret_('Nouveau secret enregistré. L’ancien ne fonctionne plus.', secret);
}

function genererSecret_() {
  return (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
}

function afficherSecret_(titre, secret) {
  console.log(titre + '\n\nGOOGLE_SCRIPT_SECRET, à copier dans Vercel :\n\n' + secret + '\n\nNe l’envoie à personne.');
}

/* ------------------------------------------------------------------ */
/* Points d'entrée de l'application Web                                */
/* ------------------------------------------------------------------ */

/** Ouvrir l'adresse /exec dans un navigateur affiche ce message : le déploiement fonctionne. */
function doGet() {
  return repondre_({ ok: true, message: 'Application Black Alps Transport en service.' });
}

function doPost(e) {
  try {
    let demande;
    try {
      demande = JSON.parse(e.postData.contents);
    } catch (erreur) {
      return repondre_({ ok: false, error: 'invalid' });
    }
    if (!demande || typeof demande !== 'object') return repondre_({ ok: false, error: 'invalid' });

    const secret = PropertiesService.getScriptProperties().getProperty('SECRET');
    if (!secret) return repondre_({ ok: false, error: 'not_installed' });
    if (!memeSecret_(demande.secret, secret)) return repondre_({ ok: false, error: 'unauthorized' });

    const actions = { ping: ping_, busy: occupations_, book: reserver_, statut: statut_, contact: contacter_ };
    const action = Object.prototype.hasOwnProperty.call(actions, demande.action) ? actions[demande.action] : null;
    return repondre_(action ? action(demande) : { ok: false, error: 'invalid' });
  } catch (erreur) {
    console.error('Erreur : ' + (erreur && erreur.message));
    return repondre_({ ok: false, error: 'error' });
  }
}

function repondre_(objet) {
  return ContentService.createTextOutput(JSON.stringify(objet)).setMimeType(ContentService.MimeType.JSON);
}

/** Compare les empreintes en entier : la durée ne dépend pas du nombre de caractères justes. */
function memeSecret_(recu, attendu) {
  if (typeof recu !== 'string') return false;
  const empreinte = (texte) =>
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texte, Utilities.Charset.UTF_8);
  const a = empreinte(recu);
  const b = empreinte(attendu);
  let ecart = a.length ^ b.length;
  for (let i = 0; i < b.length; i++) ecart |= a[i] ^ b[i];
  return ecart === 0;
}

/* ------------------------------------------------------------------ */
/* Actions                                                             */
/* ------------------------------------------------------------------ */

function ping_() {
  return agendaEnregistre_() ? { ok: true } : { ok: false, error: 'not_installed' };
}

/** Plages occupées de chaque véhicule, fusionnées et limitées à la période demandée. */
function occupations_(demande) {
  const debut = instant_(demande.from);
  const fin = instant_(demande.to);
  if (!debut || !fin || fin <= debut || fin - debut > 62 * JOUR_MS) return { ok: false, error: 'invalid' };
  const agenda = agendaEnregistre_();
  if (!agenda) return { ok: false, error: 'not_installed' };

  const plages = plagesBloquantes_(agenda, debut, fin);
  const busy = {};
  VEHICULES.forEach((vehicule) => {
    busy[vehicule] = fusionner_(plages.filter((p) => concerne_(p, vehicule)), debut.getTime(), fin.getTime());
  });
  return { ok: true, busy: busy };
}

function fusionner_(plages, debut, fin) {
  const fusion = [];
  plages
    .map((p) => ({ debut: Math.max(p.debut, debut), fin: Math.min(p.fin, fin) }))
    .sort((a, b) => a.debut - b.debut)
    .forEach((plage) => {
      const derniere = fusion[fusion.length - 1];
      if (derniere && plage.debut <= derniere.fin) derniere.fin = Math.max(derniere.fin, plage.fin);
      else fusion.push(plage);
    });
  return fusion.map((p) => ({ start: new Date(p.debut).toISOString(), end: new Date(p.fin).toISOString() }));
}

function reserver_(demande) {
  const r = lireReservation_(demande);
  if (!r) return { ok: false, error: 'invalid' };
  const agenda = agendaEnregistre_();
  if (!agenda) return { ok: false, error: 'not_installed' };

  // Un seul enregistrement à la fois : deux clients ne peuvent pas prendre le même créneau.
  const verrou = LockService.getScriptLock();
  if (!verrou.tryLock(10000)) return { ok: false, error: 'locked' };
  let evenements;
  let doublon = false;
  try {
    const existants = r.trajets.map((t) => trouverTrajet_(agenda, r, t));
    const commence = existants.find(Boolean);
    // La même demande garde sa référence, même si un premier essai s'est arrêté en route.
    if (commence) r.reference = commence.getTag('reference');
    const dossier = commence ? parReference_(agenda, r.reference).filter((ev) => !estRendu_(ev)) : [];
    // Un trajet confirmé est promis au client : seule l'entreprise peut encore le changer.
    if (dossier.some(estConfirme_)) return { ok: false, error: 'confirmed' };
    // Un trajet que l'entreprise a déplacé de plusieurs jours se retrouve par l'autre.
    r.trajets.forEach((t, i) => {
      existants[i] = existants[i] || dossier.find((ev) => memeTrajet_(ev, r, t)) || null;
    });

    // Même trajet, autre message ou autre détail : la dernière version l'emporte.
    const corriges = existants.filter((ev) => ev && ev.getTag('empreinte') !== r.empreinte);
    r.version = Math.max.apply(null, [0].concat(dossier.map((ev) => Number(ev.getTag('version')) || 0)));
    doublon = existants.every(Boolean) && corriges.length === 0;
    if (doublon) {
      evenements = existants;
    } else {
      if (commence) r.version += 1;
      else if (enAttente_(agenda, client_(r.email)) >= ATTENTE_MAX) return { ok: false, error: 'too_many' };

      const manquants = r.trajets.filter((t, i) => !existants[i]);
      const enConflit = manquants.find((t) => {
        const debut = new Date(t.debut.getTime() - t.avant * MINUTE_MS);
        const fin = new Date(t.fin.getTime() + t.apres * MINUTE_MS);
        // Une demande à compléter ne se bloque pas elle-même.
        return plagesBloquantes_(agenda, debut, fin).some(
          (p) => concerne_(p, r.vehicule) && !(commence && p.reference === r.reference)
        );
      });
      if (enConflit) return { ok: false, error: 'conflict', sens: enConflit.sens };

      // Retour retiré, ou demandé à une autre heure : l'ancien ne doit plus bloquer le véhicule. À faire avant
      // la correction : si Google s'arrête ici, la demande renvoyée reprend au même endroit.
      dossier.filter((ev) => !r.trajets.some((t) => memeTrajet_(ev, r, t))).forEach((ev) => ev.deleteEvent());

      r.trajets.forEach((t, i) => {
        if (corriges.includes(existants[i])) corriger_(existants[i], r, t);
      });
      evenements = existants.filter(Boolean).concat(creerEvenements_(agenda, r, manquants));
    }
  } finally {
    verrou.releaseLock();
  }

  const corrigee = r.version > 0;
  const reponse = { ok: true, reference: r.reference, version: r.version, corrected: corrigee, duplicate: doublon, emailSent: false };
  // Le site envoie lui-même les e-mails quand Resend est relié.
  if (demande.emails === false) return reponse;

  const [premier] = evenements;
  // Déjà traitée : on n'écrit de nouveau que si l'entreprise n'a pas pu être prévenue.
  if (doublon && premier.getTag('emails') !== 'echec') {
    reponse.emailSent = premier.getTag('emails') === 'envoyes';
    return reponse;
  }
  // L'agenda fait foi : un e-mail qui ne part pas n'annule pas la réservation.
  const envoi = envoyerEmailsReservation_(r, corrigee);
  reponse.emailSent = envoi.client;
  try {
    premier.setTag('emails', !envoi.entreprise ? 'echec' : envoi.client ? 'envoyes' : 'sans-copie');
  } catch (erreur) {
    console.warn('Étiquette e-mail non enregistrée.');
  }
  return reponse;
}

/**
 * Lit l'état d'une demande et, si « statut » est donné, l'inscrit : titre,
 * couleur, et créneau rendu après un refus ou une annulation. Un créneau rendu
 * a pu être repris : la demande ne se rouvre pas.
 *
 * La lecture donne aussi l'empreinte de la dernière version de la demande et
 * les heures de l'agenda : l'entreprise a pu déplacer l'événement.
 */
function statut_(demande) {
  const reference = ligne_(demande.reference, 20);
  const voulu = demande.statut;
  const ecrire = voulu !== undefined && voulu !== null;
  if (!/^BA-[A-Z0-9]{4,10}$/.test(reference) || (ecrire && !['confirme', 'refuse', 'annule'].includes(voulu))) {
    return { ok: false, error: 'invalid' };
  }
  const agenda = agendaEnregistre_();
  if (!agenda) return { ok: false, error: 'not_installed' };

  const evenements = parReference_(agenda, reference);
  if (evenements.length === 0) return { ok: false, error: 'not_found' };

  if (!ecrire) {
    return {
      ok: true,
      statut: evenements[0].getTag('statut') || 'attente',
      empreinte: evenements[0].getTag('empreinte') || '',
      // Un événement passé en « Toute la journée » n'a plus d'heure à donner.
      trajets: evenements
        .filter((ev) => !ev.isAllDayEvent())
        .map((ev) => ({ sens: ev.getTag('trajet'), debut: ev.getStartTime().toISOString() })),
    };
  }
  if (voulu === 'confirme' && evenements.some(estRendu_)) return { ok: false, error: 'invalid' };

  evenements.forEach((ev) => {
    ev.setTitle(TITRES[voulu] + ' · ' + sansStatut_(ev.getTitle()));
    ev.setColor(voulu === 'confirme' ? CalendarApp.EventColor.GREEN : CalendarApp.EventColor.GRAY);
    if (voulu !== 'confirme') ev.setTransparency(CalendarApp.EventTransparency.TRANSPARENT);
    // En dernier : l'état inscrit garantit que le reste est fait.
    ev.setTag('statut', voulu);
  });
  return { ok: true, statut: voulu };
}

function contacter_(demande) {
  const nom = ligne_(demande.nom, 100);
  const email = email_(demande.email);
  const telephone = ligne_(demande.telephone, 30);
  const message = texte_(demande.message, 2000);
  if (!nom || !email || !message) return { ok: false, error: 'invalid' };

  const envoye = envoyer_({
    to: Session.getEffectiveUser().getEmail(),
    replyTo: email,
    name: 'Site ' + ENTREPRISE,
    subject: 'Message du site · ' + nom,
    titre: 'Message reçu par le site',
    intro: [],
    details: [['Nom', nom], ['E-mail', email], ['Téléphone', telephone], ['Message', message]],
    fin: ['Répondez à cet e-mail pour écrire à ' + nom + '.'],
  });
  return envoye ? { ok: true, emailSent: true } : { ok: false, error: 'error' };
}

/* ------------------------------------------------------------------ */
/* Agenda                                                              */
/* ------------------------------------------------------------------ */

function agendaEnregistre_() {
  const id = PropertiesService.getScriptProperties().getProperty('AGENDA_ID');
  return id ? CalendarApp.getCalendarById(id) : null;
}

/** Les trajets d'une demande, sur toute la période réservable : l'entreprise a pu les déplacer. */
function parReference_(agenda, reference) {
  const maintenant = Date.now();
  return agenda
    .getEvents(new Date(maintenant - 31 * JOUR_MS), new Date(maintenant + 400 * JOUR_MS))
    .filter((ev) => ev.getTag('reference') === reference);
}

/** Nombre de demandes à venir et sans réponse d'un client : sinon, une seule personne pourrait bloquer tous les véhicules. */
function enAttente_(agenda, client) {
  const maintenant = Date.now();
  const references = agenda
    .getEvents(new Date(maintenant), new Date(maintenant + 400 * JOUR_MS))
    .filter((ev) => ev.getTag('client') === client && !estRendu_(ev) && !estConfirme_(ev))
    .map((ev) => ev.getTag('reference'));
  return new Set(references).size;
}

/**
 * Ce qui est occupé entre deux instants, trajets à vide compris :
 * - une demande du site (étiquette « vehicule ») ne concerne que son véhicule ;
 * - un événement ajouté à la main concerne tous les véhicules ;
 * - un événement avec des heures marqué « Disponible » ne bloque rien ;
 * - un événement « Toute la journée » bloque toujours : Google le marque
 *   « Disponible » d'office, et un congé passerait inaperçu. Sauf une demande
 *   refusée ou annulée, dont le créneau est rendu.
 */
function plagesBloquantes_(agenda, debut, fin) {
  // Fenêtre élargie : une course finie juste avant peut encore bloquer par son retour à vide.
  const marge = MARGE_MAX * MINUTE_MS;
  return agenda
    .getEvents(new Date(debut.getTime() - marge), new Date(fin.getTime() + marge))
    .filter((ev) => (ev.isAllDayEvent() && !estRendu_(ev)) || !estDisponible_(ev))
    .map((ev) => Object.assign(plageOccupee_(ev), { vehicule: ev.getTag('vehicule'), reference: ev.getTag('reference') }))
    .filter((p) => p.debut < fin.getTime() && p.fin > debut.getTime());
}

function concerne_(plage, vehicule) {
  return !plage.vehicule || plage.vehicule === vehicule;
}

/** Horaires de l'événement, plus les trajets à vide notés par le site. */
function plageOccupee_(ev) {
  return {
    debut: ev.getStartTime().getTime() - minutes_(ev.getTag('avant')) * MINUTE_MS,
    fin: ev.getEndTime().getTime() + minutes_(ev.getTag('apres')) * MINUTE_MS,
  };
}

function minutes_(valeur) {
  const n = Math.round(Number(valeur));
  return n > 0 ? Math.min(n, MARGE_MAX) : 0;
}

function estDisponible_(ev) {
  const etat = ev.getTransparency();
  return etat === CalendarApp.EventTransparency.TRANSPARENT || String(etat) === 'TRANSPARENT';
}

/** Demande refusée ou annulée : son créneau est libre, elle ne compte plus. */
function estRendu_(ev) {
  return ['refuse', 'annule'].includes(ev.getTag('statut'));
}

/** Trajet confirmé, depuis le site ou en écrivant « CONFIRMÉ » dans le titre, avec ou sans accent. */
function estConfirme_(ev) {
  return ev.getTag('statut') === 'confirme' || /^\s*confirm[ée]e?s?(?!\p{L})/iu.test(ev.getTitle().normalize('NFC'));
}

/**
 * Trajet déjà inscrit lors d'un envoi précédent. Cherché un jour plus large :
 * l'entreprise a pu déplacer l'événement.
 */
function trouverTrajet_(agenda, r, trajet) {
  const debut = new Date(trajet.debut.getTime() - JOUR_MS);
  const fin = new Date(trajet.fin.getTime() + JOUR_MS);
  return agenda.getEvents(debut, fin).find((ev) => ev.getTag('reference') && !estRendu_(ev) && memeTrajet_(ev, r, trajet)) || null;
}

/** Même demande renvoyée, ou même trajet demandé avec un autre détail. L'heure de l'événement ne compte pas. */
function memeTrajet_(ev, r, trajet) {
  return (
    ev.getTag('trajet') === trajet.sens &&
    ((r.empreinte !== '' && ev.getTag('empreinte') === r.empreinte) || ev.getTag('identite') === identite_(r, trajet))
  );
}

/** Même véhicule, même adresse e-mail, même sens, mêmes heures. */
function identite_(r, t) {
  return empreinte_([r.vehicule, r.email.toLowerCase(), t.sens, t.debut.toISOString(), t.fin.toISOString()].join('|'));
}

/** Reconnaît les demandes d'un même client. */
function client_(email) {
  return empreinte_('client|' + email.toLowerCase());
}

/** Les étiquettes ne laissent pas lire l'adresse du client. */
function empreinte_(texte) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texte, Utilities.Charset.UTF_8)
    .map((octet) => ((octet + 256) % 256).toString(16).padStart(2, '0'))
    .join('');
}

function etiqueter_(ev, r, t) {
  ev.setTag('vehicule', r.vehicule);
  ev.setTag('reference', r.reference);
  ev.setTag('trajet', t.sens);
  ev.setTag('identite', identite_(r, t));
  ev.setTag('client', client_(r.email));
  ev.setTag('avant', String(t.avant));
  ev.setTag('apres', String(t.apres));
  ev.setTag('version', String(r.version));
  if (r.empreinte) ev.setTag('empreinte', r.empreinte);
}

/** Met l'événement à jour avec la demande renvoyée. L'heure de l'agenda reste : l'entreprise a pu la changer. */
function corriger_(ev, r, t) {
  ev.setTitle(titre_(r, t));
  ev.setDescription(description_(r, t));
  ev.setLocation(pourAgenda_(t.depart));
  etiqueter_(ev, r, t);
}

/** Titre sans son état, écrit par le site ou à la main. */
function sansStatut_(titre) {
  return titre.normalize('NFC').replace(/^\s*(?:[àa] confirmer|confirm[ée]e?s?|annul[ée]e?s?)\s*·\s*/iu, '');
}

/** Crée tous les trajets, ou aucun. */
function creerEvenements_(agenda, r, trajets) {
  const crees = [];
  try {
    trajets.forEach((t) => {
      const ev = agenda.createEvent(titre_(r, t), t.debut, t.fin, {
        description: description_(r, t),
        location: pourAgenda_(t.depart),
      });
      crees.push(ev);
      etiqueter_(ev, r, t);
      ev.setColor(CalendarApp.EventColor.ORANGE);
    });
    return crees;
  } catch (erreur) {
    crees.forEach((ev) => {
      try {
        ev.deleteEvent();
      } catch (autre) {
        console.error('Événement à supprimer à la main, référence ' + r.reference);
      }
    });
    throw erreur;
  }
}

function titre_(r, t) {
  const court = (s) => (s.length > 60 ? s.slice(0, 59) + '…' : s);
  const trajet =
    r.type === 'mise-a-disposition'
      ? 'Mise à disposition ' + duree_(t) + ' · ' + court(t.depart)
      : court(t.depart) + ' → ' + court(t.arrivee);
  return pourAgenda_([TITRES.attente, trajet, r.vehiculeNom, r.passagers + ' pers.'].join(' · '));
}

function description_(r, t) {
  const lignes = [['Référence', r.reference], ['Trajet', TYPES[r.type] + (r.type === 'aller-retour' ? ', ' + t.sens : '')]]
    .concat([['Départ', t.depart], ['Arrivée', t.arrivee]])
    .concat(detailsVoyage_(r, t.sens))
    .concat(detailsClient_(r));
  const vide = [t.avant && t.avant + ' min avant', t.apres && t.apres + ' min après'].filter(Boolean).join(' et ');
  return pourAgenda_(
    enTexte_(lignes) +
      '\n\nDemande reçue par le site. L’heure de fin est une estimation.' +
      (vide ? ' Le site garde aussi ' + vide + ' le trajet pour la route à vide.' : '')
  );
}

/** Google Agenda interprète le HTML des descriptions : on neutralise les chevrons. */
function pourAgenda_(s) {
  return s.replace(/</g, '‹').replace(/>/g, '›');
}

/* ------------------------------------------------------------------ */
/* E-mails                                                             */
/* ------------------------------------------------------------------ */

/**
 * L'entreprise d'abord : si le quota du jour est presque atteint, c'est ce message qui compte.
 * Dit lesquels des deux e-mails sont partis.
 */
function envoyerEmailsReservation_(r, corrigee) {
  const trajets = r.trajets.map((t) => [
    r.type === 'aller-retour' ? (t.sens === 'aller' ? 'Aller' : 'Retour') : 'Départ',
    dateFr_(t.debut) + '\n' + (t.arrivee ? t.depart + ' → ' + t.arrivee : t.depart) +
      (r.type === 'mise-a-disposition' ? '\nVéhicule à disposition ' + duree_(t) : ''),
  ]);
  const communs = [['Référence', r.reference]].concat(trajets, detailsVoyage_(r));

  const entreprise = envoyer_({
    to: Session.getEffectiveUser().getEmail(),
    replyTo: r.email,
    name: 'Site ' + ENTREPRISE,
    subject: (corrigee ? 'Corrigée, à confirmer · ' : 'À confirmer · ') + dateFr_(r.trajets[0].debut) + ' · ' + r.nom + ' · ' + r.reference,
    titre: corrigee ? 'Demande corrigée par le client' : 'Nouvelle demande de réservation',
    intro: [
      (corrigee ? 'Elle remplace la précédente, avec la même référence. ' : '') +
        'La demande est inscrite dans l’agenda «\u00A0' + NOM_AGENDA + '\u00A0», à confirmer.',
    ],
    details: communs.concat(detailsClient_(r)),
    fin: ['Répondez à cet e-mail pour envoyer au client le prix et la confirmation.'],
  });

  // Le client ne reçoit ni son message ni de lien : le formulaire ne peut pas servir à envoyer du spam.
  if (!entreprise) console.warn('Demande ' + r.reference + ' inscrite, mais l’e-mail à l’entreprise n’est pas parti.');
  const copie = r.langue === 'en' ? copieAnglaise_(r) : {
    subject: 'Votre demande de réservation ' + r.reference,
    titre: 'Nous avons bien reçu votre demande',
    intro: [
      'Bonjour ' + sansLien_(r.nom) + ',',
      'Merci pour votre demande. Elle n’est pas encore confirmée\u00A0: nous vous répondons avec le prix et la confirmation.',
    ],
    details: communs.map((d) => [d[0], sansLien_(d[1])]),
    fin: [
      'Une correction, une question\u00A0? Répondez à cet e-mail ou appelez-nous au ' + TELEPHONE_ENTREPRISE + ', en indiquant votre référence.',
      'Black Alps Transport\nRoute du Canal Neuf 33, 3977 Granges',
    ],
  };
  const client = resteAssez_() && copiePermise_(r.email) && envoyer_(Object.assign({ to: r.email, replyTo: EMAIL_ENTREPRISE, name: ENTREPRISE }, copie));
  return { entreprise: entreprise, client: client };
}

/** La même copie, dans la langue de la page où le client a réservé. */
function copieAnglaise_(r) {
  const retour = r.type === 'aller-retour';
  const trajets = r.trajets.map((t) => [
    retour ? (t.sens === 'aller' ? 'Outward' : 'Return') : 'Pick-up',
    dateEn_(t.debut) + '\n' + (t.arrivee ? t.depart + ' → ' + t.arrivee : t.depart) +
      (r.type === 'mise-a-disposition' ? '\nHire by the hour, ' + duree_(t) : ''),
  ]);
  const vols = retour
    ? [['Outward flight or train', r.vol], ['Return flight or train', r.volRetour]]
    : [['Flight or train', r.vol]];
  const details = [['Reference', r.reference]].concat(trajets, [
    ['Vehicle', VEHICULES_EN[r.vehicule]],
    ['Passengers', String(r.passagers)],
    ['Wheelchairs', r.fauteuils ? String(r.fauteuils) : ''],
    ['Luggage', r.bagages],
  ], vols);
  return {
    subject: 'Your booking request ' + r.reference,
    titre: 'We have received your request',
    intro: [
      'Hello ' + sansLien_(r.nom) + ',',
      'Thank you for your request. It is not confirmed yet: we reply with the price and the confirmation.',
    ],
    details: details.map((d) => [d[0], sansLien_(d[1])]),
    fin: [
      'A correction, a question? Reply to this email or call us on +41 79 268 02 03, quoting your reference.',
      'Black Alps Transport\nRoute du Canal Neuf 33, 3977 Granges, Switzerland',
    ],
  };
}

/** Garde les derniers e-mails du jour pour prévenir l'entreprise. */
function resteAssez_() {
  const reste = quotaRestant_();
  if (typeof reste !== 'number' || reste > QUOTA_RESERVE) return true;
  console.warn('Copie au client non envoyée. Quota restant : ' + reste);
  return false;
}

/**
 * Le formulaire accepte n'importe quelle adresse : sans limite, il pourrait
 * servir à inonder la boîte de quelqu'un.
 */
function copiePermise_(email) {
  try {
    const cache = CacheService.getScriptCache();
    const cle = 'copies:' + email.toLowerCase();
    const envoyees = Number(cache.get(cle)) || 0;
    if (envoyees >= COPIES_MAX) return false;
    cache.put(cle, String(envoyees + 1), 6 * 60 * 60);
  } catch (erreur) {
    console.warn('Compteur de copies indisponible.');
  }
  return true;
}

function envoyer_(m) {
  const details = m.details.filter((d) => d[1]);
  const paragraphe = (s) => '<p style="margin:0 0 16px">' + html_(s) + '</p>';
  try {
    MailApp.sendEmail({
      to: m.to,
      replyTo: m.replyTo,
      name: m.name,
      subject: ligne_(m.subject, 200),
      body: m.intro.concat([enTexte_(details)], m.fin).join('\n\n'),
      htmlBody:
        '<div style="max-width:560px;font-family:Arial,Helvetica,sans-serif;font-size:16px;line-height:1.5;color:#14181B">' +
        '<h1 style="margin:0 0 16px;font-size:22px;font-weight:normal">' + html_(m.titre) + '</h1>' +
        m.intro.map(paragraphe).join('') +
        '<table style="width:100%;margin:0 0 24px;border-collapse:collapse;font-size:16px">' +
        details
          .map(
            (d) =>
              '<tr><td style="padding:10px 16px 10px 0;border-top:1px solid #D5DBDD;vertical-align:top;color:#4A5459;white-space:nowrap">' +
              html_(d[0]) +
              '</td><td style="padding:10px 0;border-top:1px solid #D5DBDD;vertical-align:top">' +
              html_(d[1]) +
              '</td></tr>'
          )
          .join('') +
        '</table>' +
        m.fin.map(paragraphe).join('') +
        '</div>',
    });
    return true;
  } catch (erreur) {
    // Sans le message d'origine : il peut contenir l'adresse du client.
    console.error('E-mail non envoyé. Quota restant : ' + quotaRestant_());
    return false;
  }
}

function quotaRestant_() {
  try {
    return MailApp.getRemainingDailyQuota();
  } catch (erreur) {
    return 'inconnu';
  }
}

/* ------------------------------------------------------------------ */
/* Lecture et mise en forme                                            */
/* ------------------------------------------------------------------ */

/** Relit la demande sans faire confiance à l'appelant ; null si elle est inexploitable. */
function lireReservation_(d) {
  const trajets = (Array.isArray(d.trajets) ? d.trajets : []).map((t) => ({
    sens: t && t.sens,
    debut: instant_(t && t.debut),
    fin: instant_(t && t.fin),
    depart: ligne_(t && t.depart, 160),
    arrivee: ligne_(t && t.arrivee, 160),
    avant: minutes_(t && t.avant),
    apres: minutes_(t && t.apres),
  }));
  const sensAttendus = d.type === 'aller-retour' ? 'aller,retour' : 'aller';
  const r = {
    reference: ligne_(d.reference, 20),
    empreinte: ligne_(d.empreinte, 64),
    type: d.type,
    vehicule: d.vehicule,
    vehiculeNom: ligne_(d.vehiculeNom, 60) || String(d.vehicule),
    passagers: Number(d.passagers),
    fauteuils: Number(d.fauteuils) || 0,
    bagages: ligne_(d.bagages, 120),
    vol: ligne_(d.vol, 40),
    volRetour: ligne_(d.volRetour, 40),
    nom: ligne_(d.nom, 100),
    email: email_(d.email),
    telephone: ligne_(d.telephone, 30),
    message: texte_(d.message, 1300),
    langue: d.langue === 'en' ? 'en' : 'fr',
    trajets: trajets,
  };
  const valide =
    /^BA-[A-Z0-9]{4,10}$/.test(r.reference) &&
    Object.prototype.hasOwnProperty.call(TYPES, r.type) &&
    VEHICULES.includes(r.vehicule) &&
    r.passagers >= 1 &&
    r.passagers <= 16 &&
    r.nom &&
    r.email &&
    trajets.map((t) => t.sens).join() === sensAttendus &&
    trajets.every((t) => t.debut && t.fin && t.fin > t.debut && t.fin - t.debut <= JOUR_MS && (t.depart || t.arrivee));
  return valide ? r : null;
}

/** `sens` : pour un seul des deux trajets d'un aller-retour, dont on ne donne alors que le vol. */
function detailsVoyage_(r, sens) {
  const vols =
    r.type === 'aller-retour' && !sens
      ? [['Vol ou train aller', r.vol], ['Vol ou train retour', r.volRetour]]
      : [['Vol ou train', sens === 'retour' ? r.volRetour : r.vol]];
  return [
    ['Véhicule', r.vehiculeNom],
    ['Passagers', String(r.passagers)],
    ['Fauteuils roulants', r.fauteuils ? String(r.fauteuils) : ''],
    ['Bagages', r.bagages],
  ].concat(vols);
}

/** Le nom du panneau d'accueil arrive en première ligne du message : le chauffeur doit le voir sans le chercher. */
function detailsClient_(r) {
  const panneau = /^Panneau[\u00A0 ]?: ([^\n]{1,200})(?:\n+|$)/.exec(r.message);
  return [
    ['Panneau', panneau ? panneau[1].trim() : ''],
    ['Nom', r.nom],
    ['Langue', r.langue === 'en' ? 'Anglais' : ''],
    ['Téléphone', r.telephone],
    ['E-mail', r.email],
    ['Message', panneau ? r.message.slice(panneau[0].length).trim() : r.message],
  ];
}

function enTexte_(details) {
  return details
    .filter((d) => d[1])
    .map((d) => d[0] + '\u00A0: ' + d[1])
    .join('\n');
}

function instant_(valeur) {
  if (typeof valeur !== 'string') return null;
  const date = new Date(valeur);
  return isNaN(date.getTime()) ? null : date;
}

/** Texte sur plusieurs lignes, sans caractères de contrôle. */
function texte_(valeur, max) {
  if (typeof valeur !== 'string') return '';
  return valeur
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, ' ')
    .trim()
    .slice(0, max);
}

/** Texte sur une seule ligne : indispensable pour les objets d'e-mail, les noms et les titres. */
function ligne_(valeur, max) {
  return texte_(valeur, 5000).replace(/[\n\u2028\u2029]+/g, ' ').slice(0, max).trim();
}

/** Une seule adresse : ni virgule ni point-virgule, qui ajouteraient des destinataires. */
function email_(valeur) {
  const email = ligne_(valeur, 160);
  return /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/.test(email) ? email : '';
}

/** Retire les adresses web et coupe les noms de domaine, que Gmail rendrait cliquables. */
function sansLien_(s) {
  return s.replace(/(?:https?:\/\/|www\.)\S*/gi, '…').replace(/\.(?=\p{L}{2})/gu, '. ');
}

function html_(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')
    .replace(/\n/g, '<br>');
}

/** « vendredi 1er janvier 2027 à 08:15 », en heure suisse. Avant 5 h du matin, la nuit est nommée : « dans la nuit de jeudi à vendredi ». */
function dateFr_(date) {
  const p = Utilities.formatDate(date, FUSEAU, 'u|d|M|yyyy|HH:mm').split('|');
  const jours = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  const jour = jours[p[0] - 1];
  const nuit = p[4] < '05:00' ? ', dans la nuit de ' + jours[(Number(p[0]) + 5) % 7] + ' à ' + jour : '';
  return jour + ' ' + (p[1] === '1' ? '1er' : p[1]) + ' ' + mois[p[2] - 1] + ' ' + p[3] + ' à ' + p[4] + nuit;
}

/** « Wednesday 20 January 2027 at 08:00 » ; avant 5 h du matin, la nuit est nommée. */
function dateEn_(date) {
  const p = Utilities.formatDate(date, FUSEAU, 'u|d|M|yyyy|HH:mm').split('|');
  const jours = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const mois = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  const jour = jours[p[0] - 1];
  const nuit = p[4] < '05:00' ? ', the night between ' + jours[(Number(p[0]) + 5) % 7] + ' and ' + jour : '';
  return jour + ' ' + p[1] + ' ' + mois[p[2] - 1] + ' ' + p[3] + ' at ' + p[4] + nuit;
}

function duree_(t) {
  const minutes = Math.round((t.fin - t.debut) / 60000);
  const reste = minutes % 60;
  return Math.floor(minutes / 60) + ' h' + (reste ? ' ' + String(reste).padStart(2, '0') : '');
}
