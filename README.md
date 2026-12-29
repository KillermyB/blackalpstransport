# Black Alps Transport

Site de Black Alps Transport Sàrl, transport avec chauffeur à Granges (Valais). Next.js, React, TypeScript, Tailwind, publié sur Vercel.

## Démarrer

```bash
npm install
npm run dev
```

`npm test`, `npm run lint` et `npm run typecheck` vérifient le code.

## Relier l’agenda Google

La réservation et le formulaire de contact passent par une petite application Google Apps Script installée dans le compte Gmail de l’entreprise. Marche à suivre : [docs/CONFIGURATION-AGENDA.md](docs/CONFIGURATION-AGENDA.md).

## Récolter et afficher les avis

Le lendemain du dernier trajet, chaque client confirmé reçoit un e-mail qui mène à `/avis`. Son avis arrive à l’entreprise par e-mail (ou par WhatsApp tant que rien n’est relié). Pour le faire paraître, on le recopie dans `lib/reviews.ts`. Marche à suivre : [docs/AVIS-CLIENTS.md](docs/AVIS-CLIENTS.md).

## Relier les e-mails

Resend envoie la copie au client, la demande à l’entreprise avec un bouton de réponse, la confirmation, le rappel de la veille et, le lendemain, la demande d’avis. Marche à suivre : [docs/CONFIGURATION-MAILS.md](docs/CONFIGURATION-MAILS.md).

L’agenda et Resend fonctionnent ensemble ou séparément. Sans `GOOGLE_SCRIPT_URL` et `GOOGLE_SCRIPT_SECRET`, ni `RESEND_API_KEY`, le site propose WhatsApp et le téléphone à la place.

En option, une règle de limite de requêtes sur `/api/*` dans le pare-feu Vercel protège mieux des envois abusifs que les compteurs en mémoire du site : voir la fin du même document.

## Passer sur blackalpstransport.com

Le site vit pour l’instant sur une adresse `vercel.app`, cachée à Google. Marche à suivre, dans l’ordre : [docs/BASCULE-DU-DOMAINE.md](docs/BASCULE-DU-DOMAINE.md). Les photos sont encore servies depuis l’hébergement de l’ancien site : ne pas le résilier avant de les avoir copiées dans `public/`, avec leur nouvelle adresse dans `lib/media.ts`.

## Les deux langues

Le français garde ses adresses, l’anglais est sous `/en` avec les siennes (`/flotte` et `/en/fleet`). Les deux langues partagent les mêmes composants : une phrase s’écrit `t("en français", "in English")`, au même endroit. Les adresses anglaises sont dans `lib/i18n.ts`, les messages d’erreur dans `lib/messages.ts`.

Le client reçoit ses e-mails dans la langue de la page où il a fait sa demande. L’entreprise reçoit tout en français, avec une ligne « Langue ».

## Où changer quoi

| Contenu | Fichier |
| --- | --- |
| Téléphone, adresse, réseaux, menu | `lib/site.ts` |
| Véhicules et capacités | `lib/fleet.ts` |
| Photos | `lib/media.ts` |
| Destinations, durées, altitudes | `lib/routes.ts` |
| Prix « Dès … CHF » des trajets courants | `lib/prices.ts` (`null` affiche « xxx ») |
| Avis, note Google et nombre de clients | `lib/reviews.ts` (le nombre de clients est encore un exemple) |
| Lien pour laisser un avis sur Google | `googleReview` dans `lib/site.ts` |
| Titre et description dans Google | `components/pages/`, une fois par langue |
| Image affichée quand on partage un lien | `app/(fr)/<page>/opengraph-image.tsx` et `app/(en)/en/<page>/opengraph-image.tsx`, mise en page dans `lib/share-image.tsx` |
| Fiche de l’entreprise lue par Google | `components/site/json-ld.tsx` |
| Protection des données, mentions légales | `app/(fr)/privacy/page.tsx`, `app/(fr)/mentions-legales/page.tsx`, et leur traduction dans `app/(en)/en/` |
| Délai minimal, horizon, pas horaire | `lib/booking/config.ts` |
| Textes des e-mails | `lib/email/templates.ts` |

`tests/referencement.test.ts` vérifie que chaque page garde, dans les deux langues, un titre et une description uniques, à la bonne longueur, et figure dans le plan du site. Une donnée de plus gardée dans le navigateur ou envoyée à un service doit être ajoutée à la page Protection des données.
