# Relier le site à Resend pour les e-mails

À faire une fois, en 20 minutes environ, plus l’attente de la vérification du domaine. Il te faut l’accès à l’endroit où le domaine `blackalpstransport.com` est géré et au projet du site sur Vercel.

Resend est le service qui envoie les e-mails du site : la copie au client, la demande que tu reçois avec un bouton pour répondre, la confirmation, le rappel de la veille. Les noms des boutons sont en anglais, comme sur leur site.

## Avec ou sans l’agenda Google

| Ce qui est relié | Ce que fait le site |
| --- | --- |
| Rien | Le client envoie sa demande par WhatsApp. |
| Google seul | La demande est inscrite dans l’agenda. Ton compte Gmail envoie deux e-mails simples, sans bouton de réponse ni rappel. |
| Resend seul | Tous les e-mails ci-dessous partent. Le site ne connaît pas tes horaires : il ne bloque aucune heure. |
| Les deux (conseillé) | L’agenda bloque les heures prises et suit tes réponses. Resend envoie les e-mails. |

Pour l’agenda : [CONFIGURATION-AGENDA.md](CONFIGURATION-AGENDA.md). Si ton agenda était déjà relié avant l’arrivée de Resend, mets aussi son programme à jour : chapitre « Mettre le programme à jour ».

## 1. Créer le compte Resend

1. Ouvre [resend.com](https://resend.com) et crée un compte avec l’adresse de l’entreprise.
2. Choisis un mot de passe solide et active la double authentification si elle est proposée.

## 2. Ajouter le domaine

1. Dans Resend, ouvre **Domains**, puis **Add Domain**.
2. Écris `blackalpstransport.com`. Pour la région, choisis celle d’Europe.
3. Resend affiche une liste de lignes à copier, dans **Records** : ce sont les **enregistrements DNS**. Ils prouvent que le domaine est à toi, et évitent que tes e-mails finissent dans les indésirables. Laisse cette page ouverte.
4. Dans un autre onglet, connecte-toi là où ton domaine est géré : l’entreprise à qui tu paies le nom de domaine chaque année (Infomaniak, Hostpoint, Cloudflare…). Cherche la rubrique **DNS** ou **Zone DNS**.
5. Ajoute chaque ligne de Resend, une par une, en copiant le type, le nom et la valeur :
   - une ou deux lignes de type **TXT**, dont une nommée `resend._domainkey` ;
   - une ligne de type **MX** nommée `send`, avec la priorité indiquée, en général `10`.

   Copie toujours les valeurs affichées par Resend. Si le nom devient `send.blackalpstransport.com.blackalpstransport.com`, écris seulement `send`.
6. **Ne modifie et ne supprime aucune ligne déjà présente.** Les lignes de Resend s’ajoutent aux autres : la boîte `info@blackalpstransport.com` continue comme avant.
7. Reviens dans Resend et lance la vérification. Le domaine est prêt quand il est indiqué **Verified**. C’est souvent fait en 15 minutes, parfois en 72 heures.

Laisse désactivé le suivi des ouvertures et des clics (**Open tracking**, **Click tracking**) : le site annonce qu’il ne suit pas ses visiteurs, et le suivi des clics modifierait le lien de réponse.

Tu ne sais pas où le domaine est géré ? Demande à la personne qui a créé l’ancien site. Elle peut aussi ajouter ces lignes pour toi : elles ne sont pas secrètes.

## 3. Créer la clé

1. Dans Resend, ouvre **API Keys**, puis **Create API Key**.
2. Nom : `Site Black Alps`.
3. Permission : **Full access**.
4. Copie la clé qui s’affiche. Elle commence par `re_` et n’est montrée qu’une seule fois.

**Pourquoi pas « Sending access » ?** Cette permission suffit pour envoyer, y compris pour programmer le rappel. Mais [d’après Resend](https://resend.com/docs/dashboard/api-keys/permissions), elle ne permet rien d’autre : si tu annules un trajet, le site ne pourrait pas annuler le rappel, et le client recevrait quand même « votre trajet de demain ».

Une clé **Full access** donne tous les droits sur ton compte Resend. Garde-la seulement dans Vercel : ni dans un e-mail, ni dans une discussion, ni dans le code du site, qui est public.

## 4. Donner la clé au site

1. Dans [Vercel](https://vercel.com/dashboard), ouvre le projet du site, puis **Settings** > **Environment Variables**.
2. Ajoute la variable, au moins pour **Production** :

   | Name | Value |
   | --- | --- |
   | `RESEND_API_KEY` | la clé qui commence par `re_` |

3. Coche **Sensitive** si la case est proposée, puis **Save**.
4. Ouvre **Deployments**. Sur la ligne du haut : menu **…**, puis **Redeploy**. La clé ne compte qu’après cette étape.

Colle la clé directement dans Vercel. Ne l’écris jamais dans une discussion, même avec quelqu’un qui t’aide sur le site.

Deux variables facultatives :

| Name | À quoi elle sert | Sans elle |
| --- | --- | --- |
| `RESEND_TO` | l’adresse qui reçoit les demandes | `info@blackalpstransport.com` |
| `RESEND_FROM` | l’expéditeur affiché, sur le domaine vérifié | `Black Alps Transport <reservation@blackalpstransport.com>` |

L’adresse `reservation@` n’a pas besoin d’exister : quand un client répond, sa réponse arrive à `info@blackalpstransport.com`.

## 5. Tester

1. Sur le site, envoie une demande avec une adresse e-mail à toi, pour un jour de la semaine prochaine.
2. Tu dois recevoir deux e-mails : celui de l’entreprise, avec le bouton pour répondre, et la copie du client. Regarde aussi dans les indésirables.
3. Dans l’e-mail de l’entreprise, touche le bouton, puis confirme avec un petit mot. Le client reçoit la confirmation, avec un fichier pour son agenda. Tu en reçois un résumé, avec un lien pour annuler.
4. Ouvre ce lien et annule. Le client est prévenu.
5. Dans Resend, sous **Emails**, le rappel et la demande d’avis programmés doivent être indiqués comme annulés.

## Ce que fait chaque e-mail

| E-mail | Qui le reçoit | Quand |
| --- | --- | --- |
| Demande bien arrivée | le client | tout de suite après sa demande ; il dit que rien n’est encore réservé |
| Demande à confirmer | toi | au même moment, avec le bouton pour confirmer ou décliner |
| Demande corrigée, à confirmer | toi | avec l’agenda Google, quand le client change un détail ou son retour avant ta réponse ; il remplace le précédent |
| Trajet confirmé | le client | quand tu confirmes, avec ton mot (prix, nom du chauffeur) et un fichier pour son agenda |
| Pas disponible | le client | quand tu déclines |
| Rappel | le client | la veille du trajet à 18 h ; un pour l’aller et un pour le retour. Pour un départ entre minuit et 5 h, il dit « cette nuit » |
| Demande d’avis | le client | le lendemain du dernier trajet à 10 h, avec un lien vers la page Avis |
| Trajet confirmé, résumé | toi | quand tu confirmes ; **garde-le, son lien permet d’annuler** |
| Trajet annulé | le client | quand tu annules ; le rappel et la demande d’avis ne partent plus |
| Message bien reçu | le client | après le formulaire de contact |
| Message du site | toi | après le formulaire de contact |
| Nouvel avis | toi | quand un client laisse un avis sur le site |

Un client qui réserve sur les pages en anglais reçoit ses e-mails en anglais. Les tiens restent en français, avec la ligne « Langue : Anglais » : écris-lui ton mot en anglais.

Pour écrire au client, réponds simplement à la demande : ta réponse part chez lui.

## À savoir

- **Le rappel et la demande d’avis se programment 30 jours à l’avance au plus.** Si tu confirmes un trajet plus lointain, il n’y a pas de rappel automatique, et la page te le dit. Pour l’avis, envoie toi-même le lien de la page. Pour un aller-retour, chaque trajet compte à part.
- **Chaque e-mail « à confirmer » reçoit une seule réponse.** Toucher deux fois « Confirmer » n’envoie pas deux e-mails. Si tu rouvres le lien plus tard, la page montre la réponse déjà donnée.
- **Sans l’agenda Google, le site oublie.** Seul l’appareil avec lequel tu as répondu s’en souvient. Après 24 heures, un vieux lien ouvert ailleurs pourrait envoyer une deuxième réponse : ne l’utilise plus. De même, un client qui renvoie la même demande plus de dix minutes après peut t’en faire recevoir une deuxième.
- **Le client corrige sa demande.** Avec l’agenda Google, tu reçois « Demande corrigée », et l’ancien lien ne répond plus. Sans l’agenda, tu reçois un deuxième e-mail avec la même référence, et les deux liens marchent : réponds toujours depuis le dernier.
- **Un trajet passé ne se confirme plus et ne s’annule plus en ligne.** Le client ne reçoit rien.
- **Un numéro étranger sans indicatif n’a pas de bouton WhatsApp.** `06 12 34 56 78` ou `07 78 12 34 56` peut venir de plusieurs pays : le message risquerait d’arriver chez un inconnu. Appelle, ou écris par e-mail.
- **Le lien est privé.** Celui qui l’a peut répondre à ta place : ne transfère pas ces e-mails. Il cesse de marcher trois jours après le trajet.
- **Changer la clé Resend annule les anciens liens.** Le site ne les reconnaît plus. Réponds alors aux demandes en cours depuis l’e-mail, et annule les rappels dans Resend si besoin.
- **Un trajet déplacé dans l’agenda avant ta réponse** : la page te montre la nouvelle heure, et c’est elle que le client reçoit. **Après ta confirmation**, rien ne part et le rappel garde l’ancienne heure : préviens le client, et annule ce rappel dans Resend.

## Limites du compte gratuit

Resend offre [100 e-mails par jour et 3000 par mois](https://resend.com/docs/knowledge-base/account-quotas-and-limits). Une demande que tu confirmes en compte six, sept avec un retour. Cela fait une quinzaine de demandes par jour.

Une fois la limite du jour atteinte :
- avec l’agenda Google, la demande y est inscrite et ton compte Gmail te prévient ;
- sans l’agenda, le client voit que l’envoi n’a pas abouti et peut t’écrire par WhatsApp.

Une même adresse reçoit au plus cinq copies en six heures, pour que personne ne puisse inonder la boîte de quelqu’un d’autre. Une même connexion internet envoie au plus une vingtaine de demandes par jour.

## Facultatif : freiner les envois abusifs

Le site limite déjà les envois répétés. Pour une limite plus stricte, ajoute une règle dans le pare-feu de Vercel. Le compte gratuit en permet une :

1. Dans le projet, ouvre **Firewall**, puis **Configure** et **+ New Rule**.
2. Condition : **Request Path**, **Starts with**, `/api/`.
3. Action : **Rate Limit**, 100 requêtes en 60 secondes, par **IP**.
4. **Save Rule**, puis **Review Changes** et **Publish**.

Ne descends pas beaucoup plus bas : le calendrier de réservation fait plusieurs demandes par visite.

## En cas de problème

| Ce que tu vois | Quoi faire |
| --- | --- |
| Le bouton de la réservation dit toujours « Envoyer par WhatsApp » | `RESEND_API_KEY` manque pour **Production**, ou le **Redeploy** n’a pas été fait. |
| « Nous n’avons pas pu confirmer l’envoi » à chaque essai | Le domaine n’est pas **Verified**, ou la clé a été supprimée dans Resend. |
| Tu reçois un e-mail simple de ton compte Gmail, sans bouton | Resend a refusé l’envoi : limite du jour, domaine ou clé. La demande est bien dans l’agenda. |
| « Votre référence… la copie par e-mail n’a pas pu partir » | La demande est arrivée. L’adresse du client est peut-être fausse : appelle-le. |
| Le rappel part malgré l’annulation | La clé est une « Sending access ». Dans Resend, passe-la en **Full access**. |
| « L’agenda Google n’a pas été mis à jour » | Corrige l’événement à la main. Si cela se répète, le programme Google n’est pas à jour : voir [CONFIGURATION-AGENDA.md](CONFIGURATION-AGENDA.md). |
| Tu veux la cause exacte | Dans Vercel, **Logs** : les lignes `[e-mails]` la donnent, sans aucune donnée de client. |
