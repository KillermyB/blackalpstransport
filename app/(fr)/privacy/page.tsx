import type { Metadata } from "next";
import Link from "@/components/ui/link";
import { LegalPage, type LegalSection } from "@/components/story/legal";
import { alternates } from "@/lib/page-meta";
import { mailHref, site, telHref } from "@/lib/site";

export const metadata: Metadata = {
  title: "Protection des données",
  description:
    "Les données que Black Alps Transport reçoit quand vous réservez ou écrivez, leur usage, leur lieu d’enregistrement et vos droits.",
  alternates: alternates("fr", "/privacy"),
  robots: { index: true, follow: true },
};

const ext = { target: "_blank", rel: "noopener noreferrer" };

const sections: LegalSection[] = [
  {
    id: "responsable",
    title: "Qui est responsable de vos données",
    body: (
      <>
        <p>
          {site.legalName}, {site.address.street}, {site.address.zip} {site.address.city}, {site.address.country}, est
          responsable du traitement des données décrit ici, au sens de la loi fédérale sur la protection des données (LPD).
        </p>
        <p>
          Pour toute question sur vos données&nbsp;: <a href={mailHref}>{site.email}</a> ou{" "}
          <a href={telHref} className="nums whitespace-nowrap">{site.phone}</a>.
        </p>
      </>
    ),
  },
  {
    id: "donnees",
    title: "Les données que nous recevons",
    body: (
      <>
        <p>Nous recevons ce que vous écrivez dans nos formulaires&nbsp;:</p>
        <ul>
          <li>
            Pour une réservation&nbsp;: votre nom, votre e-mail, votre téléphone, le trajet, les dates et les heures, le
            véhicule, le nombre de passagers et de fauteuils roulants, les bagages, le numéro de vol ou de train, le nom
            à écrire sur le panneau d’accueil et votre message.
          </li>
          <li>Pour une prise de contact&nbsp;: votre nom, votre e-mail, votre téléphone et votre message.</li>
          <li>
            Pour un avis&nbsp;: votre note, votre texte, votre nom, votre e-mail et, si vous les donnez, le trajet et sa
            référence.
          </li>
          <li>Dans tous les cas, la langue de la page, pour vous répondre dans cette langue.</li>
        </ul>
        <p>Nous recevons aussi ce que vous nous dites au téléphone, par e-mail, sur WhatsApp ou sur Instagram.</p>
        <p>
          Si vous réservez pour quelqu’un d’autre, informez cette personne que vous nous transmettez ses données.
        </p>
      </>
    ),
  },
  {
    id: "sante",
    title: "Fauteuil roulant et santé",
    body: (
      <p>
        L’usage d’un fauteuil roulant ou un besoin d’aide peut révéler une information sur la santé. La loi protège
        particulièrement ces données. Nous les utilisons seulement pour choisir le véhicule et préparer la prise en charge.
        Indiquez-nous ce qui est utile au trajet, sans détail médical. Vous pouvez aussi nous le dire par téléphone.
      </p>
    ),
  },
  {
    id: "utilisation",
    title: "À quoi elles servent",
    body: (
      <>
        <p>
          À organiser votre trajet et à vous répondre&nbsp;: vérifier qu’un véhicule est libre, établir le prix, confirmer
          la réservation, vous joindre le jour du départ. Nous les utilisons aussi pour tenir notre comptabilité et
          respecter nos obligations légales.
        </p>
        <p>
          Un avis sert à améliorer nos trajets. Il peut paraître sur ce site avec sa note, votre prénom et le trajet, jamais
          avec votre nom de famille ni votre e-mail. Demandez-nous de le retirer quand vous voulez.
        </p>
        <p>
          Nous ne vendons pas vos données et nous ne les utilisons pas pour de la publicité. Le calendrier du site
          n’affiche que des plages occupées, sans aucune information sur les autres clients.
        </p>
      </>
    ),
  },
  {
    id: "lieu",
    title: "Où elles sont enregistrées",
    body: (
      <>
        <p>Trois prestataires techniques peuvent traiter ces données pour nous&nbsp;:</p>
        <ul>
          <li>
            Google. Votre demande de réservation est inscrite dans l’agenda Google de l’entreprise, avec vos coordonnées.
            Les e-mails qu’elle reçoit ou vous écrit peuvent passer par son compte Gmail.
          </li>
          <li>
            Resend (Plus Five Five, Inc., États-Unis), un service d’envoi d’e-mails. Les messages automatiques peuvent être envoyés
            par ce service&nbsp;: la copie de votre demande, notre réponse, le rappel avant le départ, l’e-mail du
            lendemain qui demande votre avis, et l’annonce que reçoit l’entreprise.
          </li>
          <li>
            Vercel, qui héberge ce site. Le contenu des formulaires passe par ses serveurs de Francfort, en Allemagne,
            pour arriver jusqu’à nous. Le site n’a pas de base de données et n’en garde pas de copie.
          </li>
        </ul>
        <p>
          L’e-mail qui annonce votre demande à l’entreprise peut contenir un lien pour y répondre. Ce lien porte la demande
          elle-même, sous forme chiffrée&nbsp;: elle n’est lisible que sur la page de réponse, ouverte avec ce lien. Il
          cesse de fonctionner trois jours après le trajet.
        </p>
        <p>
          Vos données peuvent donc être traitées hors de Suisse, en Allemagne, dans d’autres pays de l’Union européenne et
          aux États-Unis. Google et Vercel déclarent respecter le cadre de protection des données convenu entre la Suisse
          et les États-Unis (Swiss-U.S. Data Privacy Framework). Le contrat de Resend reprend les clauses types de l’Union
          européenne, adaptées au droit suisse. Vous pouvez lire{" "}
          <a href="https://policies.google.com/privacy?hl=fr-CH" {...ext}>les règles de Google</a>,{" "}
          <a href="https://vercel.com/legal/privacy-notice" {...ext}>celles de Vercel</a> et{" "}
          <a href="https://resend.com/legal/privacy-policy" {...ext}>celles de Resend</a>.
        </p>
        <p>En dehors de ces prestataires, nous transmettons vos données seulement si le trajet ou la loi l’exige.</p>
      </>
    ),
  },
  {
    id: "journaux",
    title: "Journaux techniques",
    body: (
      <>
        <p>
          Comme sur tout site, l’hébergeur enregistre des informations techniques à chaque visite&nbsp;: adresse IP, date
          et heure, page demandée, type de navigateur. L’adresse d’une page de réservation ouverte depuis un autre endroit
          du site peut contenir le trajet que vous venez d’indiquer et le nom écrit sur le panneau d’accueil. Ces
          informations servent à faire fonctionner le site, à corriger les pannes et à empêcher les abus.
        </p>
        <p>
          Pour freiner les envois répétés, le site compte aussi les messages par adresse IP et par adresse e-mail. Ce
          compteur est temporaire et ne sert à rien d’autre.
        </p>
      </>
    ),
  },
  {
    id: "cookies",
    title: "Cookies et mémoire du navigateur",
    body: (
      <>
        <p>
          Ce site n’utilise ni mesure d’audience, ni publicité, ni cookie de suivi. C’est pourquoi aucun bandeau ne vous
          demande votre accord. Les photos, la police et la carte viennent du site lui-même&nbsp;: en lisant nos pages,
          votre navigateur ne contacte aucun autre service.
        </p>
        <p>
          Pour que vous ne perdiez rien en changeant de page, le site utilise la mémoire de session de votre navigateur.
          Elle garde&nbsp;:
        </p>
        <ul>
          <li>
            la réservation que vous préparez&nbsp;: trajet, dates, heures, passagers, fauteuils roulants, véhicule,
            bagages, numéro de vol ou de train et nom du panneau d’accueil&nbsp;;
          </li>
          <li>après l’envoi, le récapitulatif de la demande et sa référence&nbsp;;</li>
          <li>
            l’horaire que vous composez sur la page <Link href="/transport-sur-mesure">Transport sur mesure</Link>&nbsp;;
          </li>
          <li>
            le nom que vous écrivez sur le panneau d’accueil de la page{" "}
            <Link href="/business-et-vip">Business et VIP</Link>&nbsp;;
          </li>
          <li>le fait que l’animation d’ouverture a été vue, pour ne pas la rejouer.</li>
        </ul>
        <p>
          Votre nom, votre e-mail, votre téléphone et votre message n’y sont jamais inscrits. Cette mémoire reste sur votre
          appareil et s’efface quand vous fermez l’onglet.
        </p>
      </>
    ),
  },
  {
    id: "liens",
    title: "WhatsApp, Instagram et autres liens",
    body: (
      <p>
        Le site contient des liens vers WhatsApp, Instagram, Facebook et Google Maps. Rien n’est transmis à ces services
        tant que vous n’ouvrez pas le lien. Un message WhatsApp préparé sur le site est transmis à WhatsApp quand vous
        l’ouvrez, avec le trajet, ce que vous y avez écrit et les coordonnées que vous avez indiquées. Ensuite, leurs
        propres règles s’appliquent. Si vous préférez ne pas utiliser WhatsApp, le téléphone et l’e-mail restent à votre disposition.
      </p>
    ),
  },
  {
    id: "duree",
    title: "Combien de temps nous les gardons",
    body: (
      <p>
        Nous gardons vos données le temps d’organiser le trajet et d’en assurer le suivi, puis aussi longtemps que la loi
        nous y oblige, par exemple dix ans pour les pièces comptables. Elles sont ensuite supprimées. Vous pouvez demander
        leur suppression plus tôt&nbsp;: nous les supprimons, sauf si la loi nous impose de les conserver.
      </p>
    ),
  },
  {
    id: "droits",
    title: "Vos droits",
    body: (
      <>
        <p>Vous pouvez nous demander&nbsp;:</p>
        <ul>
          <li>si nous traitons des données sur vous, et lesquelles&nbsp;;</li>
          <li>de corriger une donnée fausse&nbsp;;</li>
          <li>de supprimer vos données ou de cesser de les utiliser&nbsp;;</li>
          <li>de vous remettre, dans un format électronique courant, les données que vous nous avez confiées.</li>
        </ul>
        <p>
          Écrivez à <a href={mailHref}>{site.email}</a>. Nous pouvons vous demander de prouver votre identité, pour ne pas
          remettre vos données à quelqu’un d’autre.
        </p>
        <p>
          Vous pouvez aussi vous adresser au Préposé fédéral à la protection des données et à la transparence (PFPDT)&nbsp;:{" "}
          <a href="https://www.edoeb.admin.ch/fr" {...ext}>edoeb.admin.ch</a>.
        </p>
      </>
    ),
  },
  {
    id: "modifications",
    title: "Modifications",
    body: <p>Si le fonctionnement du site change, nous mettons cette page à jour. La version publiée ici est celle qui s’applique.</p>,
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      lang="fr"
      title="Protection des données"
      lead="Vos données servent à organiser votre trajet et à vous répondre. Voici ce que nous recevons, où nous l’enregistrons et ce que vous pouvez demander."
      updated="Dernière mise à jour&nbsp;: décembre 2026"
      sections={sections}
    />
  );
}
