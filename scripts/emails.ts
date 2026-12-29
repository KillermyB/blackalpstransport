/**
 * Écrit les e-mails du site dans un dossier, pour les regarder dans un navigateur. N'envoie rien.
 *
 *   npx tsx scripts/emails.ts <dossier>
 *
 * Le dossier contient ensuite index.html, une page et un texte par e-mail, et leurs images.
 * Les personnes et les adresses sont inventées.
 */
import { cp, mkdir, writeFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { zurichToUtc } from "@/lib/booking/time";
import { escapeHtml, mailSiteUrl } from "@/lib/email/layout";
import {
  confirmationEntreprise, demandeAvis, demandeRecue, messageRecu, nouveauMessage, nouvelAvis, nouvelleDemande, rappelVeille, trajetAnnule, trajetConfirme, trajetIndisponible,
} from "@/lib/email/templates";
import type { ContactMail, Email, MailLeg, TripMail } from "@/lib/email/types";

const at = (date: string, time: string) => zurichToUtc(date, time)!.toISOString();
const leg = (sens: MailLeg["sens"], date: string, from: string, to: string, depart: string, arrivee: string): MailLeg => ({
  sens, debut: at(date, from), fin: at(date, to), depart, arrivee,
});

const person = { nom: "Camille Rey", email: "exemple@exemple.ch", telephone: "079 000 00 00" };

const zermatt: TripMail = {
  ...person,
  reference: "BA-7K3QX",
  type: "aller-simple",
  trajets: [leg("aller", "2027-01-02", "09:30", "10:40", "Rue de l’Exemple 12, Granges", "Zermatt, Hôtel de l’Exemple")],
  vehicule: "classe-v",
  passagers: 4,
  fauteuils: 0,
  bagages: "4 valises, 3 paires de skis",
  vol: "",
  message: "Bonjour, nous voyageons avec un enfant de quatre ans.\nPouvez-vous prévoir un rehausseur ? Merci d’avance.",
};
const geneve: TripMail = {
  ...zermatt,
  reference: "BA-M4T8W",
  type: "aller-retour",
  trajets: [
    leg("aller", "2027-07-16", "05:15", "07:05", "Rue de l’Exemple 12, Granges", "Genève Aéroport"),
    leg("retour", "2027-07-30", "21:45", "23:35", "Genève Aéroport", "Rue de l’Exemple 12, Granges"),
  ],
  vehicule: "classe-s",
  passagers: 2,
  vol: "LX 0000",
  volRetour: "LX 0001",
  bagages: "",
};
const chartered: TripMail = {
  ...zermatt,
  reference: "BA-C9R2H",
  type: "mise-a-disposition",
  trajets: [leg("aller", "2027-05-01", "14:00", "20:00", "Avenue de l’Exemple 3, Martigny", "")],
  vehicule: "pmr",
  passagers: 6,
  fauteuils: 1,
  bagages: "",
  message: "",
};
const night: TripMail = {
  ...zermatt,
  reference: "BA-N5F8D",
  trajets: [leg("aller", "2027-07-17", "01:00", "02:50", "Genève Aéroport", "Rue de l’Exemple 12, Granges")],
  vol: "LX 0000",
  bagages: "",
  message: "",
};
const contact: ContactMail = {
  ...person,
  message: "Bonjour,\n\nNous organisons une sortie pour vingt personnes au mois de juin et nous cherchons deux véhicules pour la journée.\n\nPouvez-vous me rappeler pour en parler ?",
};

/** Le nom du panneau arrive en tête du message, comme le formulaire l'envoie. */
const board: TripMail = { ...geneve, message: `Panneau\u00A0: Famille Rey\n\nNous arrivons avec un enfant de quatre ans.` };

const lien = `${mailSiteUrl()}/demande#exemple-de-jeton`;
const note = "Le prix est celui convenu au téléphone. Votre chauffeur s’appelle Dominique : il vous attend devant l’entrée, dans un van noir.";

const mails: { id: string; group: string; name: string; mail: Email }[] = [
  { id: "1-demande-recue", group: "Au client", name: "Demande reçue", mail: demandeRecue(zermatt) },
  { id: "2-trajet-confirme", group: "Au client", name: "Trajet confirmé", mail: trajetConfirme(zermatt, { note }) },
  { id: "3-trajet-indisponible", group: "Au client", name: "Pas disponible", mail: trajetIndisponible(geneve, { note: "Tous nos véhicules sont déjà sur la route ce jour-là. Le lendemain matin, c’est possible." }) },
  { id: "4-rappel-veille", group: "Au client", name: "Rappel de la veille", mail: rappelVeille(zermatt, { sens: "aller", note: "Votre chauffeur s’appelle Dominique." }) },
  { id: "5-trajet-annule", group: "Au client", name: "Trajet annulé", mail: trajetAnnule(chartered, { note: "" }) },
  { id: "6-message-recu", group: "Au client", name: "Message reçu", mail: messageRecu(contact) },
  { id: "10-demande-avis", group: "Au client", name: "Demande d’avis, le lendemain", mail: demandeAvis(zermatt) },
  { id: "7-nouvelle-demande", group: "À l’entreprise", name: "Nouvelle demande", mail: nouvelleDemande(zermatt, { lien, agenda: true }) },
  { id: "8-confirmation-entreprise", group: "À l’entreprise", name: "Confirmation", mail: confirmationEntreprise(geneve, { lien, rappel: at("2027-07-15", "18:00") }) },
  { id: "9-nouveau-message", group: "À l’entreprise", name: "Nouveau message", mail: nouveauMessage(contact) },
  { id: "11-nouvel-avis", group: "À l’entreprise", name: "Nouvel avis", mail: nouvelAvis({ ...person, note: 4, avis: "Ici, les mots du client, tels qu’il les a écrits.", trajet: "Zermatt", reference: zermatt.reference }) },
  { id: "2c-heure-changee", group: "Autres cas", name: "Trajet confirmé, heure changée", mail: trajetConfirme(zermatt, { note, demande: [{ sens: "aller", debut: at("2027-01-02", "09:00") }] }) },
  { id: "7b-demande-corrigee", group: "Autres cas", name: "Demande corrigée, avec un panneau", mail: nouvelleDemande(board, { lien, agenda: true, corrected: true }) },
  { id: "7c-numero-etranger", group: "Autres cas", name: "Nouvelle demande, numéro sans indicatif", mail: nouvelleDemande({ ...chartered, telephone: "06 00 00 00 00" }, { lien, agenda: false }) },
  { id: "2b-aller-retour-confirme", group: "Autres cas", name: "Aller-retour confirmé, sans mot", mail: trajetConfirme(geneve, { note: "" }) },
  { id: "4b-rappel-du-retour", group: "Autres cas", name: "Rappel du retour", mail: rappelVeille(geneve, { sens: "retour", note: "" }) },
  { id: "4c-rappel-de-nuit", group: "Autres cas", name: "Rappel d’un départ de nuit", mail: rappelVeille(night, { sens: "aller", note: "" }) },
  { id: "1b-mise-a-disposition", group: "Autres cas", name: "Mise à disposition, route inconnue", mail: demandeRecue(chartered) },
];

function index(): string {
  const groups = [...new Set(mails.map((m) => m.group))];
  const list = groups.map((g) => `<h2>${g}</h2><ul>${mails.filter((m) => m.group === g).map((m) => `<li><a href="${m.id}.html" target="mail"><b>${escapeHtml(m.name)}</b><span>${escapeHtml(m.mail.subject)}</span></a> <a class="txt" href="${m.id}.txt" target="mail">texte</a></li>`).join("")}</ul>`).join("");
  return `<!DOCTYPE html><html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Les e-mails de Black Alps Transport</title><style>
*{box-sizing:border-box}body{margin:0;font:16px/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif;color:#101416;background:#e3e8e9;display:grid;grid-template-columns:340px 1fr;height:100vh}
nav{padding:28px 24px;overflow:auto;background:#0a0a0a;color:#ffffff}h1{font-size:24px;font-weight:400;line-height:1.2;margin:0}h2{font-size:16px;font-weight:400;color:#a7b0b5;margin:28px 0 4px}ul{list-style:none;margin:0;padding:0}
li{display:flex;gap:12px;justify-content:space-between;border-top:1px solid #39424a}a{color:inherit;text-decoration:none;padding:10px 0}a b{display:block;font-weight:500}a span{font-size:15px;color:#a7b0b5}a:hover b,.txt{text-decoration:underline}.txt{color:#a7b0b5;font-size:15px}
main{display:flex;justify-content:center;gap:24px;padding:24px;min-width:0}iframe{border:0;background:#ffffff;width:min(100%,680px);height:100%}
@media(max-width:800px){body{display:block;height:auto}main{display:none}}</style></head><body><nav><h1>Les e-mails de Black Alps Transport</h1>${list}</nav><main><iframe name="mail" title="E-mail choisi" src="${mails[0].id}.html"></iframe></main></body></html>`;
}

async function main() {
  const out = process.argv[2];
  if (!out) throw new Error("Indiquez un dossier : npx tsx scripts/emails.ts <dossier>");
  const dir = resolve(out);
  await mkdir(dir, { recursive: true });
  await cp(join(process.cwd(), "public/email"), join(dir, "email"), { recursive: true });
  for (const { id, mail } of mails) {
    // Les images locales, pour regarder sans être en ligne.
    await writeFile(join(dir, `${id}.html`), mail.html.replaceAll(`${mailSiteUrl()}/email/`, "email/"));
    await writeFile(join(dir, `${id}.txt`), `Objet : ${mail.subject}\n\n${mail.text}`);
    console.log(`${id}`.padEnd(28), `${(Buffer.byteLength(mail.html) / 1024).toFixed(1)} Ko`.padEnd(9), mail.subject);
  }
  await writeFile(join(dir, "index.html"), index());
  console.log(`\n${join(dir, "index.html")}`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
