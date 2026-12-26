# Exigences : cartes et progression

## Introduction

Cette spec ajoute les cartes (bonus ramassés sur la piste et utilisés au bon moment) et la progression entre les parties (pièces, collection, deck, améliorations, sauvegarde). C'est ce qui donne envie de revenir jouer.

Prérequis : la spec `coeur-du-jeu` est terminée.

## Exigences

### Exigence 1 : cartes sur la piste

**Histoire :** En tant que joueur, je veux trouver des cartes sur la piste, pour avoir des bonus à utiliser.

#### Critères d'acceptation

1. LE JEU DOIT faire apparaître des cartes sur la piste, en moyenne une tous les 250 m (valeur réglable).
2. LES cartes qui apparaissent DOIVENT être tirées uniquement parmi le deck choisi par le joueur.
3. UNE carte DOIT toujours être placée à un endroit atteignable, sur une voie libre et jamais au milieu d'un pattern difficile.
4. UNE carte sur la piste DOIT être reconnaissable de loin (forme de carte qui flotte et tourne, icône de son effet).
5. LA génération des cartes DOIT dépendre de la graine.

### Exigence 2 : main

**Histoire :** En tant que joueur, je veux garder mes cartes pour les utiliser quand je veux.

#### Critères d'acceptation

1. QUAND la balle touche une carte, LE JEU DOIT l'ajouter à la main.
2. LA main DOIT contenir au plus 2 cartes.
3. SI la main est pleine, ALORS LA carte ramassée DOIT être convertie en 10 pièces, avec un retour visuel.
4. LE HUD DOIT afficher les cartes en main, la plus ancienne en premier.
5. LA main DOIT être vide au début de chaque partie.

### Exigence 3 : utiliser une carte

**Histoire :** En tant que joueur, je veux activer une carte d'un geste, sans quitter la piste des yeux.

#### Critères d'acceptation

1. QUAND le joueur glisse vers le bas ET que la main n'est pas vide, LE JEU DOIT utiliser la carte la plus ancienne.
2. QUAND une carte est utilisée, LE JEU DOIT afficher son effet et sa durée restante (jauge).
3. SI une carte du même type est déjà active, ALORS LE JEU DOIT remettre sa durée au maximum (pas de cumul).
4. PLUSIEURS cartes de types différents PEUVENT être actives en même temps.
5. QUAND la main est vide, LE glissement vers le bas NE DOIT rien faire.

### Exigence 4 : effets des cartes

**Histoire :** En tant que joueur, je veux des effets clairs et utiles.

#### Critères d'acceptation

1. **Bouclier** : PENDANT sa durée (4 s au niveau 1), LA balle NE DOIT PAS mourir en touchant un obstacle ou une zone d'eau ou de lave. Le bouclier NE protège PAS d'une chute dans un trou.
2. **Prisme** : PENDANT sa durée (5 s), LA balle DOIT compter comme les 3 matières à la fois : elle casse les vitres, passe l'électricité, flotte et résiste à la lave. Elle saute avec la force du Bois.
3. **Ralenti** : PENDANT sa durée (3 s), LE monde DOIT avancer à 50 % de sa vitesse, alors que les gestes restent immédiats.
4. **Aimant** : PENDANT sa durée (8 s), LES pièces à moins de 5 m DOIVENT être attirées vers la balle.
5. **Seconde chance** : carte passive. SI la balle meurt avec cette carte en main, ALORS LE JEU DOIT consommer la carte, replacer la balle 20 m avant l'obstacle, sur une voie sûre, avec 1,5 s d'invincibilité. Une seule fois par partie.
6. **Bélier** : PENDANT sa durée (3 s), LA balle DOIT détruire les obstacles qu'elle touche (pas les zones ni les trous).
7. CHAQUE effet actif DOIT avoir un signe visuel sur la balle (halo, couleur, particules).

### Exigence 5 : pièces

**Histoire :** En tant que joueur, je veux garder les pièces gagnées, pour acheter des choses.

#### Critères d'acceptation

1. À la fin d'une partie, LES pièces ramassées DOIVENT être ajoutées au total sauvegardé.
2. L'écran de fin DOIT afficher les pièces gagnées et le nouveau total.
3. LE total de pièces DOIT être visible dans le menu.

### Exigence 6 : collection et deck

**Histoire :** En tant que joueur, je veux choisir les cartes qui peuvent apparaître, pour construire mon style de jeu.

#### Critères d'acceptation

1. AU premier lancement, LE joueur DOIT posséder Bouclier et Ralenti.
2. LES autres cartes DOIVENT pouvoir être débloquées contre des pièces (prix réglables).
3. LE deck DOIT contenir entre 1 et 4 cartes, choisies parmi celles débloquées.
4. LE JEU DOIT empêcher de lancer une partie avec un deck vide.
5. LE deck choisi DOIT être sauvegardé.

### Exigence 7 : améliorations

**Histoire :** En tant que joueur, je veux améliorer mes cartes, pour progresser sur le long terme.

#### Critères d'acceptation

1. CHAQUE carte DOIT avoir 3 niveaux.
2. CHAQUE niveau DOIT améliorer la carte (durée plus longue, rayon plus grand, ou probabilité d'apparition plus forte pour Seconde chance).
3. LE coût d'une amélioration DOIT augmenter avec le niveau.
4. SI le joueur n'a pas assez de pièces, ALORS LE bouton d'amélioration DOIT être désactivé et afficher le prix manquant.

### Exigence 8 : sauvegarde

**Histoire :** En tant que joueur, je ne veux jamais perdre ma progression.

#### Critères d'acceptation

1. LA sauvegarde DOIT contenir : pièces, cartes débloquées, niveaux des cartes, deck, meilleur score.
2. LA sauvegarde DOIT avoir un numéro de version et une fonction de migration pour les anciennes versions.
3. SI la sauvegarde est illisible, ALORS LE JEU DOIT garder une copie de l'ancienne donnée, repartir de valeurs par défaut et ne pas planter.
4. LA sauvegarde DOIT être écrite après chaque partie et après chaque achat.

### Exigence 9 : écran du deck

**Histoire :** En tant que joueur, je veux un écran simple pour gérer mes cartes.

#### Critères d'acceptation

1. LE menu DOIT donner accès à un écran « Cartes ».
2. L'écran DOIT montrer toutes les cartes : débloquées ou non, niveau, effet, prix.
3. LE joueur DOIT pouvoir ajouter ou retirer une carte du deck d'un tap.
4. L'écran DOIT être utilisable d'une main en portrait.
