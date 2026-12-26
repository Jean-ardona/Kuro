# Exigences : publication mobile

## Introduction

Cette spec transforme le jeu web en application Android avec Capacitor, jusqu'à la publication sur le Google Play Store. iOS est hors périmètre pour l'instant : construire une application iPhone demande un Mac avec Xcode.

Prérequis : les autres specs sont terminées. Android Studio doit être installé sur le PC (environ 3 Go à télécharger ; il fonctionne avec 8 Go de RAM si on ferme les autres applications pendant les builds).

## Exigences

### Exigence 1 : application Android

**Histoire :** En tant que joueur, je veux installer le jeu comme une vraie application.

#### Critères d'acceptation

1. LE projet DOIT produire une application Android avec Capacitor, à partir du build de production.
2. UNE seule commande documentée DOIT reconstruire le jeu et mettre à jour le projet Android.
3. L'application DOIT fonctionner sans connexion internet.
4. L'application DOIT démarrer en moins de 3 secondes sur un téléphone milieu de gamme.

### Exigence 2 : affichage

**Histoire :** En tant que joueur, je veux un jeu en plein écran, bien adapté à mon téléphone.

#### Critères d'acceptation

1. L'application DOIT être verrouillée en mode portrait.
2. L'application DOIT être en plein écran (barres système masquées pendant la partie).
3. L'interface DOIT respecter les zones de sécurité (encoche, coins arrondis, barre de navigation).
4. L'écran NE DOIT PAS se mettre en veille pendant une partie.

### Exigence 3 : cycle de vie

**Histoire :** En tant que joueur, je ne veux pas perdre ma partie si je reçois un appel.

#### Critères d'acceptation

1. QUAND l'application passe en arrière-plan, LE JEU DOIT se mettre en pause et couper le son.
2. QUAND l'application revient au premier plan, LE JEU DOIT afficher l'écran de pause ; la partie reprend après un compte à rebours de 3 secondes.
3. QUAND le joueur appuie sur le bouton retour d'Android pendant une partie, LE JEU DOIT mettre en pause.
4. QUAND le joueur appuie sur retour dans un écran de menu, LE JEU DOIT revenir à l'écran précédent ; depuis le menu principal, il DOIT quitter l'application.

### Exigence 4 : sauvegarde et vibrations natives

**Histoire :** En tant que joueur, je veux que ma progression soit conservée par l'application.

#### Critères d'acceptation

1. DANS l'application, `platform/storage.ts` DOIT utiliser Capacitor Preferences.
2. AU premier lancement d'une version qui change de stockage, LES données existantes DOIVENT être reprises.
3. DANS l'application, `platform/haptics.ts` DOIT utiliser le plugin Capacitor Haptics.

### Exigence 5 : identité de l'application

**Histoire :** En tant que joueur, je veux reconnaître le jeu sur mon écran d'accueil.

#### Critères d'acceptation

1. L'application DOIT avoir un nom, une icône adaptative et un écran de démarrage aux couleurs du jeu.
2. LE nom du jeu DOIT être choisi avec l'utilisateur avant cette tâche.

### Exigence 6 : version de publication

**Histoire :** En tant que développeur, je veux publier une version signée sur le Play Store.

#### Critères d'acceptation

1. LE projet DOIT produire un fichier `.aab` signé pour le Play Store.
2. LA clé de signature NE DOIT JAMAIS être ajoutée au dépôt Git. Son mot de passe DOIT être lu depuis une variable d'environnement ou un fichier ignoré par Git.
3. LE numéro de version DOIT être augmenté à chaque publication (version visible et `versionCode`).
4. LA procédure de publication DOIT être documentée pas à pas dans `docs/publication.md`.

### Exigence 7 : fiche Play Store

**Histoire :** En tant que développeur, je veux une fiche de magasin prête à remplir.

#### Critères d'acceptation

1. LE projet DOIT contenir les textes de la fiche (titre, description courte, description longue) en français.
2. LE projet DOIT contenir au moins 4 captures d'écran en portrait et une image de présentation.
3. LE projet DOIT contenir une politique de confidentialité indiquant qu'aucune donnée personnelle n'est collectée (à mettre à jour si des publicités ou des statistiques sont ajoutées plus tard).

### Exigence 8 : vérification finale

**Histoire :** En tant que développeur, je veux être sûr que la version publiée fonctionne.

#### Critères d'acceptation

1. L'application DOIT être testée sur au moins un vrai téléphone Android avant publication.
2. LA vérification DOIT couvrir : installation, première partie, sauvegarde après fermeture, pause par appel ou changement d'application, bouton retour, performance avec `?debug` (ou un équivalent caché dans les réglages).
