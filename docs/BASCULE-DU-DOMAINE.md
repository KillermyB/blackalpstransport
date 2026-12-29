# Passer le nouveau site sur blackalpstransport.com

Aujourd’hui, `www.blackalpstransport.com` montre encore l’ancien site. Ce guide fait venir le nouveau à sa place. Compte une heure de travail, puis un peu d’attente. Fais-le un jour calme, sur un ordinateur.

Trois mots utiles :
- **Vercel** : là où vit le nouveau site.
- **Gestionnaire du domaine** : l’entreprise à qui tu paies le nom `blackalpstransport.com` chaque année (Infomaniak, Hostpoint, Cloudflare, ou l’agence de l’ancien site).
- **DNS** : la liste de lignes, chez ce gestionnaire, qui dit où mène le nom. Deux lignes concernent le site. Les autres concernent surtout les e-mails.

## Les trois règles

1. **Ne résilie pas l’ancien site.** Les photos du nouveau en viennent encore (étape 1). Le domaine ou la boîte `info@blackalpstransport.com` sont peut-être aussi compris dans son abonnement.
2. **Ne touche pas aux lignes des e-mails** : `MX`, `TXT`, `resend._domainkey`, `send`. Sinon, `info@blackalpstransport.com` peut s’arrêter.
3. **Suis l’ordre.** L’étape 5 vient après la 4, sinon l’image n’apparaît pas quand on envoie le lien du site sur WhatsApp.

## 1. Rapatrier les photos

Le nouveau site va encore chercher ses photos chez l’ancien. S’il ferme, elles disparaissent.

Demande à la personne qui s’occupe du code, ou à Claude :

> Copie les photos de l’ancien site dans le projet, change leur adresse dans `lib/media.ts` et retire l’ancienne adresse de `next.config.ts`.

Tu peux faire la bascule avant, mais pas résilier l’ancien site.

## Les prix de la maquette

Tant qu’un tarif manque, le site écrit « Dès xxx CHF ». Avant l’étape 3, ouvre la page Voyage et loisirs et l’accueil : s’il reste un « xxx », donne le tarif, ou le trajet à retirer, à la personne qui s’occupe du code, ou à Claude (`lib/prices.ts`).

## Le nombre de clients

Sur l’accueil, « +300 clients satisfaits » est le chiffre de la maquette : personne ne l’a encore confirmé. Avant l’étape 3, donne le vrai à la personne qui s’occupe du code, ou à Claude (`happyClients` dans `lib/reviews.ts`), ou demande-lui de le retirer. Vérifie aussi la note Google (`googleListing`). Voir [AVIS-CLIENTS.md](AVIS-CLIENTS.md).

## 2. Garder une copie des lignes actuelles

1. Connecte-toi chez le gestionnaire du domaine et ouvre la rubrique **DNS** ou **Zone DNS**.
2. Fais une capture d’écran de **toutes** les lignes. C’est ton retour en arrière.

Tu ne trouves pas cette rubrique, ou tu ne sais pas où est le domaine ? Demande à la personne qui a créé l’ancien site. Elle peut aussi faire l’étape 4 pour toi.

## 3. Ajouter les deux adresses dans Vercel

1. Dans [Vercel](https://vercel.com/dashboard), ouvre le projet du site, puis **Settings** > **Domains**.
2. Clique sur **Add Existing** et ajoute `www.blackalpstransport.com`.
3. Ajoute aussi `blackalpstransport.com`, sans www.
4. Sur la ligne sans www, clique sur **Edit**. Dans **Redirect to**, choisis `www.blackalpstransport.com`, et un code permanent (**308** ou **301**) s’il est demandé. Enregistre.
5. Vercel affiche les lignes DNS à créer, avec leurs valeurs. Laisse cette page ouverte.

Vercel signale une configuration invalide (**Invalid Configuration**) : c’est normal, l’étape 4 n’est pas faite. L’ancien site reste en ligne pendant ce temps.

## 4. Changer les deux lignes du site

Chez le gestionnaire du domaine, dans la zone DNS :

| Type | Nom | Valeur |
| --- | --- | --- |
| `A` | `@`, ou vide, ou `blackalpstransport.com` | l’adresse en chiffres affichée par Vercel |
| `CNAME` | `www` | l’adresse affichée par Vercel, qui contient `vercel-dns` |

1. **Remplace** la valeur des lignes qui existent déjà pour ces deux noms.
2. Si `www` est aujourd’hui une ligne `A`, supprime-la, puis crée la ligne `CNAME`.
3. S’il y a plusieurs lignes `A` ou `AAAA` pour `@` ou `www`, garde seulement celles que Vercel demande.
4. Laisse tout le reste, et ne change pas les **serveurs de noms** (nameservers).
5. Retourne dans Vercel. Attends que les deux adresses soient indiquées valides. C’est souvent fait en quelques minutes, parfois en quelques heures.

Pendant l’attente, certaines personnes voient l’ancien site et d’autres le nouveau. C’est normal.

## 5. Republier le site

À faire une fois les deux adresses valides. Le site retient son adresse quand il est publié : sans cette étape, les images des liens partagés et des e-mails gardent l’ancienne.

1. Dans Vercel, ouvre **Deployments**.
2. Sur la ligne du haut : menu **…**, puis **Redeploy**.
3. Attends **Ready**.

## 6. Vérifier

| Essai | Résultat attendu |
| --- | --- |
| Ouvre `https://www.blackalpstransport.com` sur ton téléphone, sans le wifi | le nouveau site, avec un cadenas |
| Ouvre `blackalpstransport.com` | la même page, avec www |
| Ouvre `www.blackalpstransport.com/flotte`, puis `/contact` | les bonnes pages, avec les photos |
| Envoie-toi `https://www.blackalpstransport.com/flotte` sur WhatsApp | un aperçu avec le titre et une photo |
| Ouvre `www.blackalpstransport.com/sitemap.xml` | une liste d’adresses qui commencent par `https://www.blackalpstransport.com` |
| Écris à `info@blackalpstransport.com` depuis une autre adresse, puis réponds | les deux messages arrivent |
| Envoie une réservation d’essai | tu la reçois comme d’habitude ; supprime-la ensuite |

WhatsApp garde les aperçus en mémoire. S’il montre encore l’ancien, ajoute `?v=2` à la fin de l’adresse pour vérifier.

## 7. Prévenir Google

1. Ouvre la [Search Console](https://search.google.com/search-console) avec le compte Google de l’entreprise.
2. **Ajouter une propriété**, puis **Propriété de domaine** : écris `blackalpstransport.com`, sans www.
3. Google donne une ligne `TXT`. **Ajoute-la** dans la zone DNS sans rien remplacer, puis clique sur **Valider**. Si cela échoue, réessaie une heure plus tard. Garde cette ligne ensuite.
4. Menu **Sitemaps** : écris `https://www.blackalpstransport.com/sitemap.xml`, puis **Envoyer**.
5. En haut, dans la barre de recherche, colle `https://www.blackalpstransport.com/`, puis **Tester l’URL en direct**. Google doit dire que la page peut être indexée. Clique alors sur **Demander une indexation**.

Les nouveaux titres apparaissent dans Google après quelques jours ou quelques semaines.

## 8. Mettre le lien partout

- La bio Instagram et la page Facebook.
- La **fiche d’établissement Google**, celle qui s’affiche sur Google Maps. Si elle existe, change l’adresse du site. Sinon, crée-la sur [google.com/business](https://www.google.com/business/) : elle est gratuite, et c’est elle qui compte le plus pour « chauffeur privé Sion » ou « chauffeur privé Sierre ». Écris le nom, l’adresse et le téléphone exactement comme sur le site.
- Le profil WhatsApp, la signature des e-mails, les cartes de visite.

L’adresse en `vercel.app` continue de fonctionner. Elle est cachée à Google : ne la partage plus.

## 9. Fermer l’ancien site

Attends deux semaines sans problème. Avant de résilier, réponds **oui** à ces trois questions :

1. Les photos ont-elles été copiées (étape 1) et le site republié ?
2. Le domaine `blackalpstransport.com` restera-t-il à toi ? S’il est compris dans l’abonnement, fais-le d’abord transférer.
3. La boîte `info@blackalpstransport.com` continuera-t-elle ? Même remarque.

## Revenir en arrière

Remets les deux lignes DNS comme sur ta capture de l’étape 2. L’ancien site revient dès que le changement est connu partout. Rien n’est perdu dans Vercel.

## En cas de problème

| Ce que tu vois | Quoi faire |
| --- | --- |
| Vercel dit toujours **Invalid Configuration** après une journée | Compare les valeurs, lettre par lettre. Cherche une seconde ligne `A`, `AAAA` ou `CNAME` pour le même nom, et retire l’ancienne. |
| Le nom devient `www.blackalpstransport.com.blackalpstransport.com` | Écris seulement `www` dans le champ du nom. |
| Vercel demande une ligne `TXT` nommée `_vercel` | Le domaine a déjà servi sur un autre compte Vercel. Ajoute cette ligne sans rien remplacer. |
| Le site s’ouvre, mais le navigateur parle d’une connexion non sécurisée | Le certificat arrive quelques minutes après la validation. S’il ne vient pas, cherche une ligne `CAA` dans la zone DNS et montre-la à la personne qui t’aide : elle doit autoriser `letsencrypt.org`. |
| Tu vois encore l’ancien site | Essaie sur le téléphone, sans le wifi. Ton ordinateur garde l’ancienne adresse en mémoire quelques heures. |
| Les e-mails n’arrivent plus | Une ligne `MX` ou `TXT` a changé. Remets-la comme sur ta capture. |
| L’aperçu WhatsApp n’a pas d’image | L’étape 5 n’a pas été faite, ou l’a été trop tôt. Refais **Redeploy**. |
| Des photos manquent | L’ancien site a été fermé avant l’étape 1. Rouvre-le si c’est possible, puis fais copier les photos. |
