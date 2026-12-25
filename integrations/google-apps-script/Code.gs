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
const JOUR_MS = 24 * 60 * 60 * 1000;
const MINUTE_MS = 60 * 1000;
/** Trajet à vide le plus long accepté, en minutes. */
const MARGE_MAX = 6 * 60;
/** Copies envoyées à une même adresse de client en six heures. */
const COPIES_MAX = 5;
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
  console.log(titre + '\n\nGOOGLE_SCRIPT_SECRET, à copier dans Vercel :\n\n' + secret + '\n\nNe l’envoyez à personne.');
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

/** Plages occupées d'un véhicule, fusionnées et limitées à la période demandée. */
function occupations_(demande) {
  const debut = instant_(demande.from);
  const fin = instant_(demande.to);
  if (!debut || !fin || fin <= debut || fin - debut > 62 * JOUR_MS || !VEHICULES.includes(demande.vehicule)) {
    return { ok: false, error: 'invalid' };
  }
  const agenda = agendaEnregistre_();
  if (!agenda) return { ok: false, error: 'not_installed' };

  const plages = plagesBloquantes_(agenda, debut, fin, demande.vehicule)
    .map((p) => ({ debut: Math.max(p.debut, debut.getTime()), fin: Math.min(p.fin, fin.getTime()) }))
    .sort((a, b) => a.debut - b.debut);

  const fusion = [];
  plages.forEach((plage) => {
    const derniere = fusion[fusion.length - 1];
    if (derniere && plage.debut <= derniere.fin) derniere.fin = Math.max(derniere.fin, plage.fin);
    else fusion.push(plage);
  });
  return {
    ok: true,
    busy: fusion.map((p) => ({ start: new Date(p.debut).toISOString(), end: new Date(p.fin).toISOString() })),
  };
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
  try {
    const existants = r.trajets.map((t) => trouverTrajet_(agenda, r, t));
    // Même trajet, autre message ou autre détail : la dernière version l'emporte.
    const corriges = existants.filter((ev) => ev && ev.getTag('empreinte') !== r.empreinte && ev.getTag('reference') !== r.reference);
    if (existants.every(Boolean) && corriges.length === 0) {
      return {
        ok: true,
        reference: existants[0].getTag('reference'),
        duplicate: true,
        emailSent: existants[0].getTag('emails') === 'envoyes',
      };
    }
    // Si un premier essai s'est arrêté en route, on garde sa référence et on complète.
    const commence = existants.find(Boolean);
    if (commence) r.reference = commence.getTag('reference');

    const manquants = r.trajets.filter((t, i) => !existants[i]);
    const enConflit = manquants.find((t) => {
      const debut = new Date(t.debut.getTime() - t.avant * MINUTE_MS);
      const fin = new Date(t.fin.getTime() + t.apres * MINUTE_MS);
      return plagesBloquantes_(agenda, debut, fin, r.vehicule, commence && r.reference).length > 0;
    });
    if (enConflit) return { ok: false, error: 'conflict', sens: enConflit.sens };

    r.trajets.forEach((t, i) => {
      if (corriges.includes(existants[i])) corriger_(existants[i], r, t);
    });
    evenements = existants.filter(Boolean).concat(creerEvenements_(agenda, r, manquants));
  } finally {
    verrou.releaseLock();
  }

  // Le site envoie lui-même les e-mails quand Resend est relié.
  if (demande.emails === false) return { ok: true, reference: r.reference, emailSent: false };

  // L'agenda fait foi : un e-mail qui ne part pas n'annule pas la réservation.
  const emailSent = envoyerEmailsReservation_(r);
  if (emailSent) {
    try {
      evenements[0].setTag('emails', 'envoyes');
    } catch (erreur) {
      console.warn('Étiquette e-mail non enregistrée.');
    }
  }
  return { ok: true, reference: r.reference, emailSent: emailSent };
}

/**
 * Lit l'état d'une demande et, si « statut » est donné, l'inscrit : titre,
 * couleur, et créneau rendu après un refus ou une annulation. Un créneau rendu
 * a pu être repris : la demande ne se rouvre pas.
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

  // Toute la période réservable : l'entreprise a pu déplacer l'événement.
  const maintenant = Date.now();
  const evenements = agenda
    .getEvents(new Date(maintenant - 31 * JOUR_MS), new Date(maintenant + 400 * JOUR_MS))
    .filter((ev) => ev.getTag('reference') === reference);
  if (evenements.length === 0) return { ok: false, error: 'not_found' };

  const etat = evenements[0].getTag('statut') || 'attente';
  if (!ecrire) return { ok: true, statut: etat };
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

/**
 * Ce qui bloque un véhicule entre deux instants :
 * - une demande du site (étiquette « vehicule ») ne bloque que son véhicule ;
 * - un événement ajouté à la main bloque tous les véhicules ;
 * - un événement avec des heures marqué « Disponible » ne bloque rien ;
 * - un événement « Toute la journée » bloque toujours : Google le marque
 *   « Disponible » d'office, et un congé passerait inaperçu.
 * « saufReference » : demande à compléter, qui ne doit pas se bloquer elle-même.
 */
function plagesBloquantes_(agenda, debut, fin, vehicule, saufReference) {
  // Fenêtre élargie : une course finie juste avant peut encore bloquer par son retour à vide.
  const marge = MARGE_MAX * MINUTE_MS;
  const plages = [];
  agenda.getEvents(new Date(debut.getTime() - marge), new Date(fin.getTime() + marge)).forEach((ev) => {
    const plage = plageOccupee_(ev);
    if (!(plage.debut < fin.getTime() && plage.fin > debut.getTime())) return;
    const sien = ev.getTag('vehicule');
    if (sien && sien !== vehicule) return;
    if (saufReference && ev.getTag('reference') === saufReference) return;
    if (ev.isAllDayEvent() || !estDisponible_(ev)) plages.push(plage);
  });
  return plages;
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

/**
 * Trajet déjà inscrit lors d'un essai précédent : même référence, même demande
 * renvoyée, ou même trajet avec un message corrigé.
 */
function trouverTrajet_(agenda, r, trajet) {
  return (
    agenda.getEvents(trajet.debut, trajet.fin).find((ev) => {
      const reference = ev.getTag('reference');
      if (!reference || ev.getTag('trajet') !== trajet.sens || estRendu_(ev)) return false;
      return (
        reference === r.reference ||
        (r.empreinte !== '' && ev.getTag('empreinte') === r.empreinte) ||
        ev.getTag('identite') === identite_(r, trajet)
      );
    }) || null
  );
}

/** Même véhicule, même adresse e-mail, même sens, mêmes heures. L'empreinte ne laisse pas lire l'adresse. */
function identite_(r, t) {
  const texte = [r.vehicule, r.email.toLowerCase(), t.sens, t.debut.toISOString(), t.fin.toISOString()].join('|');
  return Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, texte, Utilities.Charset.UTF_8)
    .map((octet) => ((octet + 256) % 256).toString(16).padStart(2, '0'))
    .join('');
}

function etiqueter_(ev, r, t) {
  ev.setTag('vehicule', r.vehicule);
  ev.setTag('reference', r.reference);
  ev.setTag('trajet', t.sens);
  ev.setTag('identite', identite_(r, t));
  ev.setTag('avant', String(t.avant));
  ev.setTag('apres', String(t.apres));
  if (r.empreinte) ev.setTag('empreinte', r.empreinte);
}

/** Met l'événement à jour avec la demande renvoyée, sans toucher à une confirmation déjà donnée. */
function corriger_(ev, r, t) {
  const etat = ev.getTag('statut') || 'attente';
  ev.setTitle(TITRES[etat] + ' · ' + sansStatut_(titre_(r, t)));
  ev.setDescription(description_(r, t));
  ev.setLocation(pourAgenda_(t.depart));
  etiqueter_(ev, r, t);
}

/** Titre sans son état, écrit par le site ou à la main. */
function sansStatut_(titre) {
  return titre.replace(/^\s*(?:à confirmer|confirmé|annulé)\s*·\s*/i, '');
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
    .concat(detailsVoyage_(r))
    .concat([['Nom', r.nom], ['Téléphone', r.telephone], ['E-mail', r.email], ['Message', r.message]]);
  const vide = t.avant || t.apres;
  return pourAgenda_(
    enTexte_(lignes) +
      '\n\nDemande reçue par le site. L’heure de fin est une estimation.' +
      (vide ? ' Le site garde aussi ' + vide + ' min ' + (t.avant ? 'avant' : 'après') + ' le trajet pour la route à vide.' : '')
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
 * Renvoie vrai si la copie du client est partie.
 */
function envoyerEmailsReservation_(r) {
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
    subject: 'À confirmer · ' + dateFr_(r.trajets[0].debut) + ' · ' + r.nom + ' · ' + r.reference,
    titre: 'Nouvelle demande de réservation',
    intro: ['La demande est inscrite dans l’agenda « ' + NOM_AGENDA + ' », à confirmer.'],
    details: communs.concat([['Nom', r.nom], ['Téléphone', r.telephone], ['E-mail', r.email], ['Message', r.message]]),
    fin: ['Répondez à cet e-mail pour envoyer au client le prix et la confirmation.'],
  });

  // Le client ne reçoit ni son message ni de lien : le formulaire ne peut pas servir à envoyer du spam.
  if (!entreprise) console.warn('Demande ' + r.reference + ' inscrite, mais l’e-mail à l’entreprise n’est pas parti.');
  const client = resteAssez_() && copiePermise_(r.email) && envoyer_({
    to: r.email,
    replyTo: EMAIL_ENTREPRISE,
    name: ENTREPRISE,
    subject: 'Votre demande de réservation ' + r.reference,
    titre: 'Nous avons bien reçu votre demande',
    intro: [
      'Bonjour ' + sansLien_(r.nom) + ',',
      'Merci pour votre demande. Elle n’est pas encore confirmée : nous vous répondons avec le prix et la confirmation.',
    ],
    details: communs.map((d) => [d[0], sansLien_(d[1])]),
    fin: [
      'Une correction, une question ? Répondez à cet e-mail ou appelez-nous au ' + TELEPHONE_ENTREPRISE + ', en indiquant votre référence.',
      'Black Alps Transport\nRoute du Canal Neuf 33, 3977 Granges',
    ],
  });
  return client;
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
    vol: ligne_(d.vol, 20),
    nom: ligne_(d.nom, 100),
    email: email_(d.email),
    telephone: ligne_(d.telephone, 30),
    message: texte_(d.message, 1000),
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

function detailsVoyage_(r) {
  return [
    ['Véhicule', r.vehiculeNom],
    ['Passagers', String(r.passagers)],
    ['Fauteuils roulants', r.fauteuils ? String(r.fauteuils) : ''],
    ['Bagages', r.bagages],
    ['Vol ou train', r.vol],
  ];
}

function enTexte_(details) {
  return details
    .filter((d) => d[1])
    .map((d) => d[0] + ' : ' + d[1])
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

/** « vendredi 1er janvier 2027 à 08:15 », en heure suisse. */
function dateFr_(date) {
  const p = Utilities.formatDate(date, FUSEAU, 'u|d|M|yyyy|HH:mm').split('|');
  const jours = ['lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi', 'dimanche'];
  const mois = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
  return jours[p[0] - 1] + ' ' + (p[1] === '1' ? '1er' : p[1]) + ' ' + mois[p[2] - 1] + ' ' + p[3] + ' à ' + p[4];
}

function duree_(t) {
  const minutes = Math.round((t.fin - t.debut) / 60000);
  const reste = minutes % 60;
  return Math.floor(minutes / 60) + ' h' + (reste ? ' ' + String(reste).padStart(2, '0') : '');
}
