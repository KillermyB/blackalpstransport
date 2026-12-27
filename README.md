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

## Relier les e-mails

Resend envoie la copie au client, la demande à l’entreprise avec un bouton de réponse, la confirmation et le rappel de la veille. Marche à suivre : [docs/CONFIGURATION-MAILS.md](docs/CONFIGURATION-MAILS.md).

L’agenda et Resend fonctionnent ensemble ou séparément. Sans `GOOGLE_SCRIPT_URL` et `GOOGLE_SCRIPT_SECRET`, ni `RESEND_API_KEY`, le site propose WhatsApp et le téléphone à la place.

En option, une règle de limite de requêtes sur `/api/*` dans le pare-feu Vercel protège mieux des envois abusifs que les compteurs en mémoire du site : voir la fin du même document.

## Passer sur blackalpstransport.com

Le site vit pour l’instant sur une adresse `vercel.app`, cachée à Google. Marche à suivre, dans l’ordre : [docs/BASCULE-DU-DOMAINE.md](docs/BASCULE-DU-DOMAINE.md). Les photos sont encore servies depuis l’hébergement de l’ancien site : ne pas le résilier avant de les avoir copiées dans `public/`, avec leur nouvelle adresse dans `lib/media.ts`.

## Où changer quoi

| Contenu | Fichier |
| --- | --- |
| Téléphone, adresse, réseaux, menu | `lib/site.ts` |
| Véhicules et capacités | `lib/fleet.ts` |
| Photos | `lib/media.ts` |
| Destinations, durées, altitudes | `lib/routes.ts` |
| Prix « Dès … CHF » des trajets courants | `lib/prices.ts` (liste vide : aucun prix affiché) |
| Titre et description dans Google | bloc `metadata` de `app/<page>/page.tsx` |
| Image affichée quand on partage un lien | `app/<page>/opengraph-image.tsx`, mise en page dans `lib/share-image.tsx` |
| Fiche de l’entreprise lue par Google | `components/site/json-ld.tsx` |
| Protection des données, mentions légales | `app/privacy/page.tsx`, `app/mentions-legales/page.tsx` |
| Délai minimal, horizon, pas horaire | `lib/booking/config.ts` |
| Textes des e-mails | `lib/email/templates.ts` |

`tests/referencement.test.ts` vérifie que chaque page garde un titre et une description uniques, à la bonne longueur, et figure dans le plan du site. Une donnée de plus gardée dans le navigateur ou envoyée à un service doit être ajoutée à la page Protection des données.
