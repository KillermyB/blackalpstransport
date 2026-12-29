# Les avis des clients

## Comment un avis arrive

1. Le lendemain du trajet, à 10 h, le client reçoit un e-mail : « Comment s’est passé votre trajet ? ». Il part tout seul pour chaque trajet confirmé avec le bouton de l’e-mail, une fois Resend relié ([CONFIGURATION-MAILS.md](CONFIGURATION-MAILS.md)).
2. Le client touche le bouton, choisit une note et écrit quelques mots sur la page **Avis** du site.
3. Tu reçois l’avis par e-mail, avec la référence du trajet. Tant que ni Resend ni l’agenda ne sont reliés, il t’arrive par WhatsApp.

Pour un trajet réservé par téléphone ou WhatsApp, envoie toi-même le lien de la page : `/avis` en français, `/en/reviews` en anglais.

## Le faire paraître sur le site

Transfère l’avis à la personne qui s’occupe du code, ou à Claude : elle l’ajoute dans `lib/reviews.ts`. Le premier de la liste est sur l’accueil, tous sont sur la page Avis. S’il est long, choisis une de ses phrases (`extrait`) : l’accueil n’affiche qu’elle sur téléphone. Celui d’Arthur vient de ta fiche Google.

Le grand chiffre de l’accueil, « +300 clients satisfaits », est celui de la maquette. Donne le vrai, que tu peux justifier : il va dans `happyClients`, dans le même fichier.

Rien ne paraît sans toi. C’est ce qui empêche n’importe qui d’écrire sur ton site.

## Google

Un avis sur Google se voit avant même d’arriver sur le site. Après l’envoi de son avis, chaque client voit donc un bouton qui copie son texte et ouvre ta fiche Google.

Le site affiche aussi ta note Google, avec un lien vers tous les avis : 5,0 et 10 avis le 29 décembre 2026. Elle ne se met pas à jour toute seule : quand elle change, corrige `googleListing` dans `lib/reviews.ts`.

## Les règles à respecter

- **Demande à tout le monde.** Google interdit de solliciter seulement les clients contents ou de décourager les avis négatifs ([règles de Google](https://support.google.com/contributionpolicy/answer/7400114?hl=fr)). Le site montre donc le même chemin à tous, quelle que soit la note.
- **N’offre rien en échange**, ni réduction ni cadeau. Google l’interdit aussi.
- **Recopie l’avis mot pour mot**, avec sa note, et garde aussi les moins bons. N’en écris jamais toi-même.
- **Retire un avis** si son auteur le demande.
