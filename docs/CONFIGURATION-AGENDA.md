# Relier le site à Google Agenda

À faire une fois, en 15 minutes environ, sur un ordinateur. Il te faut le compte Gmail de l’entreprise et l’accès au projet sur Vercel.

Le site parlera à un petit programme installé dans ton compte Google. Ce programme crée un agenda « Black Alps · Réservations », y inscrit les demandes et envoie les e-mails. Tant que ces étapes ne sont pas faites, la réservation fonctionne par WhatsApp : le site rédige le message, le client l’envoie.

Pour des e-mails avec un bouton de réponse, une confirmation et un rappel au client, relie aussi Resend : [CONFIGURATION-MAILS.md](CONFIGURATION-MAILS.md). Le programme Google garde alors l’agenda, et n’envoie plus d’e-mails lui-même.

Selon la langue de ton compte, certains boutons peuvent porter un nom légèrement différent.

## 1. Installer le programme

1. Connecte-toi au compte Gmail de l’entreprise, puis ouvre [script.google.com](https://script.google.com).
2. Clique sur **Nouveau projet**. En haut, remplace « Projet sans titre » par `Site Black Alps`.
3. Dans le fichier `Code.gs`, efface tout, puis colle le contenu de [`integrations/google-apps-script/Code.gs`](../integrations/google-apps-script/Code.gs).
4. À gauche, clique sur la roue dentée **Paramètres du projet** et coche **Afficher le fichier manifeste « appsscript.json » dans l’éditeur**.
5. Reviens à l’**Éditeur** (icône `< >`), ouvre `appsscript.json`, efface tout, puis colle le contenu de [`integrations/google-apps-script/appsscript.json`](../integrations/google-apps-script/appsscript.json).
6. Enregistre les deux fichiers (icône disquette).
7. Ouvre de nouveau `Code.gs`. En haut, choisis la fonction **installer**, puis clique sur **Exécuter**.

### Les autorisations

1. Clique sur **Examiner les autorisations** et choisis le compte de l’entreprise.
2. Google affiche « Google n’a pas validé cette application ». C’est normal : Google contrôle les applications proposées au public, et celle-ci est la tienne, dans ton propre compte. Tes clients ne voient jamais cet écran.
3. Clique sur **Paramètres avancés**, puis sur **Accéder à Site Black Alps (non sécurisé)**.
4. Coche **toutes** les cases : gérer tes agendas, envoyer des e-mails en ton nom, voir ton adresse e-mail. Puis **Continuer**.

Continue seulement si le nom affiché est celui de ton projet et l’adresse la tienne.

En bas, le **Journal d’exécution** affiche une longue suite de lettres et de chiffres : c’est le **secret**. Copie-la. Si tu la perds, relance **installer** : elle s’affiche de nouveau, sans rien changer.

## 2. Mettre le programme en ligne

1. En haut à droite : **Déployer**, puis **Nouveau déploiement**.
2. À côté de « Sélectionner le type », clique sur la roue dentée et choisis **Application Web**.
3. **Exécuter en tant que** : **Moi**.
4. **Qui a accès** : **Tout le monde**. Ne prends pas « Tous les utilisateurs disposant d’un compte Google » : le site n’a pas de compte. L’adresse est ouverte, mais elle ne donne rien sans le secret.
5. Clique sur **Déployer** et copie l’**URL** de l’application Web. Elle se termine par `/exec`.

Vérification : ouvre cette adresse dans une fenêtre de navigation privée. Tu dois lire « Application Black Alps Transport en service. » Si Google demande de se connecter, l’accès n’est pas sur **Tout le monde**.

## 3. Donner l’adresse et le secret au site

1. Dans [Vercel](https://vercel.com/dashboard), ouvre le projet du site, puis **Settings** > **Environment Variables**.
2. Ajoute ces deux variables, chacune pour **Production** et **Preview** :

   | Name | Value |
   | --- | --- |
   | `GOOGLE_SCRIPT_URL` | l’adresse qui se termine par `/exec` |
   | `GOOGLE_SCRIPT_SECRET` | le secret copié à l’étape 1 |

3. Clique sur **Save**.
4. Ouvre **Deployments**. Sur la ligne du haut : menu **…**, puis **Redeploy**. Les variables ne comptent qu’après cette étape.

N’envoie le secret à personne et ne l’écris pas dans le code.

## 4. Tester

1. Sur le site, envoie une demande à ton nom, avec une adresse e-mail à toi.
2. Vérifie l’événement orange « À CONFIRMER » dans l’agenda « Black Alps · Réservations », et les deux e-mails : le tien et celui du client. Regarde aussi dans les indésirables.
3. Attends une minute, recharge la page et choisis le même véhicule et le même jour : l’heure de ton essai n’est plus proposée. (Si tu renvoies la même demande, même avec un autre message, le site la reconnaît et redonne la même référence, sans doublon.)
4. Supprime l’événement d’essai. Le créneau se libère en une minute environ.

Les aperçus Vercel écrivent dans le même agenda : supprime aussi tes essais faits là.

## Au quotidien

### Répondre à une demande

**Avec Resend.** Réponds avec le bouton de l’e-mail : le client est prévenu, et l’événement passe à « CONFIRMÉ » en vert ou « ANNULÉ » en gris. Un trajet décliné ou annulé rend son créneau.

**Sans Resend.** Réponds à l’e-mail reçu : ta réponse part chez le client. Écris-y le prix. Dans l’agenda, remplace « À CONFIRMER » par « CONFIRMÉ » au début du titre, avec ou sans accent. Rien n’est envoyé au client automatiquement, mais ce mot compte pour le site : à partir de là, le client ne peut plus changer sa demande par le formulaire. Pour décliner, préviens le client, puis supprime l’événement.

### Changer l’heure

Déplace l’événement dans l’agenda : le site bloque la nouvelle heure et libère l’ancienne.

| Tu déplaces l’événement | Ce qui se passe |
| --- | --- |
| **avant** de répondre, avec Resend | La page de réponse affiche « Heure changée dans votre agenda ». Si l’heure change pendant que la page est ouverte, elle te montre la nouvelle avant d’envoyer quoi que ce soit. Quand tu confirmes, le client reçoit la nouvelle heure partout : e-mail, fichier pour son agenda, rappel de la veille. L’e-mail lui dit aussi que l’heure a changé. |
| **après** avoir confirmé, ou sans Resend | Le client n’est pas prévenu, et le rappel déjà programmé garde l’ancienne heure. Appelle-le ou écris-lui. |

Tu peux aussi allonger ou raccourcir l’événement, pour bloquer le véhicule plus ou moins longtemps. L’heure de fin est une estimation du trajet, sans le retour à vide, et cette nouvelle durée n’est pas envoyée au client.

### Quand un client change sa demande

- **Le même trajet, avec un autre détail** (message, bagages, passagers) : l’événement est mis à jour et garde sa référence. Tu reçois un e-mail « Demande corrigée ». Réponds depuis celui-là : avec Resend, le bouton du précédent ne répond plus.
- **Un aller-retour qui devient un aller simple, ou dont le retour change de date ou d’heure** : l’ancien événement du retour est supprimé. La référence ne change pas.
- **Une autre heure à l’aller, ou un autre véhicule** : c’est une nouvelle demande, avec sa propre référence. Décline l’ancienne, sinon les deux restent dans l’agenda. Si la nouvelle heure touche l’ancienne avec le même véhicule, le site demande au client de t’appeler.
- **Un trajet déjà confirmé** : le formulaire ne peut plus le changer, même si le client renvoie la même demande. Le site lui demande de te répondre par e-mail.

### Annuler

Avec Resend, annule depuis le lien de l’e-mail reçu après ta confirmation. Supprimer l’événement ne prévient pas le client et n’arrête pas son rappel. Sans Resend, préviens le client, puis supprime l’événement.

### Bloquer des vacances ou quelques heures

**Des jours entiers.** Crée un événement dans l’agenda « Black Alps · Réservations », pas dans ton agenda personnel. Coche **Toute la journée** et choisis les dates. Tous les véhicules sont bloqués.

**Quelques heures.** Même chose avec une heure de début et de fin, en laissant **Occupé**. Si tu choisis **Disponible**, l’événement sert de simple note et ne bloque rien. Un événement « Toute la journée » bloque toujours, même « Disponible ».

### À savoir

- Le formulaire voit un changement de l’agenda en une minute environ. À l’envoi, l’agenda est toujours relu : deux clients ne peuvent pas prendre la même heure.
- Une demande du site ne bloque que son véhicule. Changer le nom du véhicule dans le titre ne change pas le véhicule bloqué.
- Ne déplace pas une demande vers un autre agenda : le site la croirait annulée.
- Une même adresse e-mail peut avoir cinq demandes en attente au plus, et une même connexion internet peut en envoyer une vingtaine par jour. Sans cela, une seule personne pourrait bloquer tous tes véhicules. Dès que tu réponds à une demande, la place se libère.

## Mettre le programme à jour

Pour garder la même adresse, il faut modifier le déploiement existant, pas en créer un autre.

1. Colle le nouveau `Code.gs` à la place de l’ancien et enregistre.
2. **Déployer**, puis **Gérer les déploiements**.
3. Sélectionne le déploiement actif et clique sur le crayon **Modifier**.
4. Sous **Version**, choisis **Nouvelle version**, puis **Déployer**.

L’adresse ne change pas : rien à faire dans Vercel. Si le fichier `appsscript.json` a changé, relance d’abord **installer** pour accepter les nouvelles autorisations.

## Changer le secret

À faire si le secret a pu être vu par quelqu’un.

1. Dans l’éditeur, choisis la fonction **nouveauSecret** et clique sur **Exécuter**. L’ancien secret cesse aussitôt de fonctionner.
2. Copie le nouveau secret dans `GOOGLE_SCRIPT_SECRET` sur Vercel, puis **Redeploy**.

Entre les deux, les demandes sur le site échouent et renvoient vers le téléphone.

## Limite d’e-mails

Avec Resend, ce chapitre ne compte pas : voir [CONFIGURATION-MAILS.md](CONFIGURATION-MAILS.md).

Un compte Gmail gratuit peut envoyer ainsi à 100 destinataires par jour. Une réservation en compte deux, un message de contact un seul : cela fait environ 50 réservations par jour. Les 30 derniers e-mails du jour sont gardés pour toi : le client ne reçoit alors plus de copie, et la page lui dit de noter sa référence. Au-delà, les réservations continuent d’arriver dans l’agenda, mais sans e-mail, et le formulaire de contact affiche une erreur.

Une même adresse de client reçoit au plus cinq copies en six heures, pour que personne ne puisse inonder la boîte de quelqu’un d’autre. Tu reçois toujours les tiens.

## En cas de problème

| Ce que tu vois | Quoi faire |
| --- | --- |
| Le bouton de la réservation dit toujours « Envoyer par WhatsApp » au lieu de « Envoyer la demande » | Une variable manque, l’adresse ne finit pas par `/exec`, ou le **Redeploy** n’a pas été fait. |
| « Nous n’avons pas pu confirmer l’envoi », à chaque essai | Refais la vérification de l’étape 2, en navigation privée. Si elle réussit, le secret de Vercel n’est sans doute pas celui du script : relance **installer** pour le relire, corrige-le dans Vercel, puis **Redeploy**. |
| Tu veux la cause exacte | Dans Vercel, **Logs** : les lignes `[agenda]` la donnent (« unauthorized » : mauvais secret ; « réponse illisible » : mauvais accès au déploiement). |
| Un client ne peut plus envoyer de demande : « Vous avez déjà cinq demandes en attente » | Réponds à ses demandes. Sans Resend, écris « CONFIRMÉ » au début du titre ou supprime l’événement. |
| Après une mise à jour du site, plus aucune heure n’est barrée dans le formulaire, et les **Logs** disent `[agenda] busy : refus du script (invalid)` | Le programme Google est l’ancien : suis le chapitre « Mettre le programme à jour ». |
| Une heure est refusée alors que l’agenda semble vide | Cherche un événement « Toute la journée » ce jour-là, ou une course du même véhicule juste avant ou juste après : le site garde le temps de la route à vide. La description de l’événement dit combien de minutes, avant et après. |
| La page de réponse dit « Demande corrigée » | Le client a renvoyé sa demande. Ouvre le dernier e-mail reçu pour cette référence. |
| L’agenda a été supprimé | Relance **installer** : un nouvel agenda vide est créé. |
| Un e-mail n’arrive pas | L’agenda fait foi. Dans l’éditeur, **Exécutions** (à gauche) montre les erreurs. |
