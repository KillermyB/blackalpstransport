# Relier le site à Google Agenda

À faire une fois, en 15 minutes environ, sur un ordinateur. Il faut le compte Gmail de l’entreprise et l’accès au projet sur Vercel.

Le site parlera à un petit programme installé dans votre compte Google. Ce programme crée un agenda « Black Alps · Réservations », y inscrit les demandes et envoie les e-mails. Tant que ces étapes ne sont pas faites, la réservation fonctionne par WhatsApp : le site rédige le message, le client l’envoie.

Pour des e-mails avec un bouton de réponse, une confirmation et un rappel au client, reliez aussi Resend : [CONFIGURATION-MAILS.md](CONFIGURATION-MAILS.md). Le programme Google garde alors l’agenda, et n’envoie plus d’e-mails lui-même.

Selon la langue de votre compte, certains boutons peuvent porter un nom légèrement différent.

## 1. Installer le programme

1. Connectez-vous au compte Gmail de l’entreprise, puis ouvrez [script.google.com](https://script.google.com).
2. Cliquez sur **Nouveau projet**. En haut, remplacez « Projet sans titre » par `Site Black Alps`.
3. Dans le fichier `Code.gs`, effacez tout, puis collez le contenu de [`integrations/google-apps-script/Code.gs`](../integrations/google-apps-script/Code.gs).
4. À gauche, cliquez sur la roue dentée **Paramètres du projet** et cochez **Afficher le fichier manifeste « appsscript.json » dans l’éditeur**.
5. Revenez à l’**Éditeur** (icône `< >`), ouvrez `appsscript.json`, effacez tout, puis collez le contenu de [`integrations/google-apps-script/appsscript.json`](../integrations/google-apps-script/appsscript.json).
6. Enregistrez les deux fichiers (icône disquette).
7. Ouvrez de nouveau `Code.gs`. En haut, choisissez la fonction **installer**, puis cliquez sur **Exécuter**.

### Les autorisations

1. Cliquez sur **Examiner les autorisations** et choisissez le compte de l’entreprise.
2. Google affiche « Google n’a pas validé cette application ». C’est normal : Google contrôle les applications proposées au public, et celle-ci est la vôtre, dans votre propre compte. Vos clients ne voient jamais cet écran.
3. Cliquez sur **Paramètres avancés**, puis sur **Accéder à Site Black Alps (non sécurisé)**.
4. Cochez **toutes** les cases : gérer vos agendas, envoyer des e-mails en votre nom, voir votre adresse e-mail. Puis **Continuer**.

Continuez seulement si le nom affiché est celui de votre projet et l’adresse la vôtre.

En bas, le **Journal d’exécution** affiche une longue suite de lettres et de chiffres : c’est le **secret**. Copiez-la. Si vous la perdez, relancez **installer** : elle s’affiche de nouveau, sans rien changer.

## 2. Mettre le programme en ligne

1. En haut à droite : **Déployer**, puis **Nouveau déploiement**.
2. À côté de « Sélectionner le type », cliquez sur la roue dentée et choisissez **Application Web**.
3. **Exécuter en tant que** : **Moi**.
4. **Qui a accès** : **Tout le monde**. Ne prenez pas « Tous les utilisateurs disposant d’un compte Google » : le site n’a pas de compte. L’adresse est ouverte, mais elle ne donne rien sans le secret.
5. Cliquez sur **Déployer** et copiez l’**URL** de l’application Web. Elle se termine par `/exec`.

Vérification : ouvrez cette adresse dans une fenêtre de navigation privée. Vous devez lire « Application Black Alps Transport en service. » Si Google demande de se connecter, l’accès n’est pas sur **Tout le monde**.

## 3. Donner l’adresse et le secret au site

1. Dans [Vercel](https://vercel.com/dashboard), ouvrez le projet du site, puis **Environment Variables**.
2. Ajoutez ces deux variables, chacune pour **Production** et **Preview** :

   | Name | Value |
   | --- | --- |
   | `GOOGLE_SCRIPT_URL` | l’adresse qui se termine par `/exec` |
   | `GOOGLE_SCRIPT_SECRET` | le secret copié à l’étape 1 |

3. Cliquez sur **Save**.
4. Ouvrez **Deployments**. Sur la ligne du haut : menu **…**, puis **Redeploy**. Les variables ne comptent qu’après cette étape.

N’envoyez le secret à personne et ne l’écrivez pas dans le code.

## 4. Tester

1. Sur le site, envoyez une demande à votre nom, avec une adresse e-mail à vous.
2. Vérifiez l’événement orange « À CONFIRMER » dans l’agenda « Black Alps · Réservations », et les deux e-mails : le vôtre et celui du client. Regardez aussi dans les indésirables.
3. Attendez une minute, rechargez la page et choisissez le même véhicule et le même jour : l’heure de votre essai n’est plus proposée. (Si vous renvoyez la même demande, même avec un autre message, le site la reconnaît et redonne la même référence, sans doublon.)
4. Supprimez l’événement d’essai. Le créneau se libère en une minute environ.

Les aperçus Vercel écrivent dans le même agenda : supprimez aussi vos essais faits là.

## Au quotidien

**Avec Resend.** Répondez avec le bouton de l’e-mail : le client est prévenu, et l’événement passe à « CONFIRMÉ » en vert ou « ANNULÉ » en gris. Un trajet refusé ou annulé rend son créneau. Ce qui suit vaut sans Resend, ou pour corriger à la main.

**Confirmer un trajet.** Répondez à l’e-mail reçu : votre réponse part chez le client, avec le prix. Dans l’agenda, remplacez « À CONFIRMER » par « CONFIRMÉ » et changez la couleur si vous le souhaitez. Rien n’est envoyé au client automatiquement.

**Changer l’heure ou la durée.** Déplacez ou allongez l’événement : le site suit. L’heure de fin est une estimation du trajet, sans le retour à vide.

**Refuser ou annuler.** Prévenez le client, puis supprimez l’événement. Le créneau redevient libre. Avec Resend, annulez depuis le lien de l’e-mail : supprimer l’événement ne prévient pas le client et n’arrête pas son rappel.

**Bloquer des vacances.** Créez un événement dans l’agenda « Black Alps · Réservations », pas dans votre agenda personnel. Cochez **Toute la journée** et choisissez les dates. Tous les véhicules sont bloqués.

**Bloquer quelques heures.** Même chose avec une heure de début et de fin, en laissant **Occupé**. Si vous choisissez **Disponible**, l’événement sert de simple note et ne bloque rien. Un événement « Toute la journée » bloque toujours, même « Disponible ».

À savoir :
- Une demande du site ne bloque que son véhicule. Changer le nom du véhicule dans le titre ne change pas le véhicule bloqué.
- Ne déplacez pas une demande vers un autre agenda : le site la croirait annulée.

## Mettre le programme à jour

Pour garder la même adresse, il faut modifier le déploiement existant, pas en créer un autre.

1. Collez le nouveau `Code.gs` et enregistrez.
2. **Déployer**, puis **Gérer les déploiements**.
3. Sélectionnez le déploiement actif et cliquez sur le crayon **Modifier**.
4. Sous **Version**, choisissez **Nouvelle version**, puis **Déployer**.

L’adresse ne change pas : rien à faire dans Vercel. Si le fichier `appsscript.json` a changé, relancez d’abord **installer** pour accepter les nouvelles autorisations.

## Changer le secret

À faire si le secret a pu être vu par quelqu’un.

1. Dans l’éditeur, choisissez la fonction **nouveauSecret** et cliquez sur **Exécuter**. L’ancien secret cesse aussitôt de fonctionner.
2. Copiez le nouveau secret dans `GOOGLE_SCRIPT_SECRET` sur Vercel, puis **Redeploy**.

Entre les deux, les demandes sur le site échouent et renvoient vers le téléphone.

## Limite d’e-mails

Avec Resend, ce chapitre ne compte pas : voir [CONFIGURATION-MAILS.md](CONFIGURATION-MAILS.md).

Un compte Gmail gratuit peut envoyer ainsi à 100 destinataires par jour. Une réservation en compte deux, un message de contact un seul : cela fait environ 50 réservations par jour. Les 30 derniers e-mails du jour sont gardés pour vous : le client ne reçoit alors plus de copie, et la page lui dit de noter sa référence. Au-delà, les réservations continuent d’arriver dans l’agenda, mais sans e-mail, et le formulaire de contact affiche une erreur.

Une même adresse de client reçoit au plus cinq copies en six heures, pour que personne ne puisse inonder la boîte de quelqu’un d’autre. Vous recevez toujours les vôtres.

## En cas de problème

| Ce que vous voyez | Quoi faire |
| --- | --- |
| Le bouton de la réservation dit toujours « Envoyer par WhatsApp » au lieu de « Envoyer la demande » | Une variable manque, l’adresse ne finit pas par `/exec`, ou le **Redeploy** n’a pas été fait. |
| « Nous n’avons pas pu confirmer l’envoi », à chaque essai | Refaites la vérification de l’étape 2, en navigation privée. Si elle réussit, le secret de Vercel n’est sans doute pas celui du script : relancez **installer** pour le relire, corrigez-le dans Vercel, puis **Redeploy**. |
| Vous voulez la cause exacte | Dans Vercel, **Logs** : les lignes `[agenda]` la donnent (« unauthorized » : mauvais secret ; « réponse illisible » : mauvais accès au déploiement). |
| L’agenda a été supprimé | Relancez **installer** : un nouvel agenda vide est créé. |
| Un e-mail n’arrive pas | L’agenda fait foi. Dans l’éditeur, **Exécutions** (à gauche) montre les erreurs. |
