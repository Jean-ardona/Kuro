# Exigences : mondes et modes

## Introduction

Cette spec ajoute une campagne en 4 mondes de niveaux courts, qui présente les mécaniques une par une, et le mode infini pour le score. Les niveaux sont générés par le même moteur que le mode infini, mais avec une graine et des réglages fixes : chaque niveau est donc identique d'une partie à l'autre et peut être appris.

Prérequis : les specs `coeur-du-jeu` et `cartes-et-progression` sont terminées.

## Exigences

### Exigence 1 : niveaux

**Histoire :** En tant que joueur, je veux des niveaux courts avec une arrivée, pour avoir des objectifs clairs.

#### Critères d'acceptation

1. CHAQUE niveau DOIT avoir une graine fixe, une longueur fixe et une ligne d'arrivée visible.
2. UN niveau DOIT durer entre 40 et 90 secondes pour un joueur qui ne meurt pas.
3. CHAQUE niveau DOIT définir : la vitesse de départ et maximale, les patterns autorisés et leurs poids, la densité d'obstacles, le style de terrain (plus ou moins de collines).
4. LE même niveau DOIT produire exactement la même piste à chaque partie.
5. QUAND la balle passe la ligne d'arrivée, LE JEU DOIT afficher l'écran de victoire.
6. QUAND la balle meurt dans un niveau, LE JEU DOIT proposer de recommencer le niveau depuis le début.

### Exigence 2 : mondes

**Histoire :** En tant que nouveau joueur, je veux apprendre les mécaniques une par une, pour ne pas être perdu.

#### Critères d'acceptation

1. LE JEU DOIT proposer 4 mondes, de 6 niveaux chacun, dans cet ordre :
   1. **Les Collines** : voies, saut, collines, vitre, haute barrière, piliers.
   2. **La Rivière** : eau, électricité, le Bois.
   3. **La Forge** : lave, le Métal, premières paires.
   4. **Le Chaos** : toutes les paires et tous les obstacles, vitesse élevée.
2. UN niveau NE DOIT utiliser que des obstacles déjà présentés dans ce monde ou les précédents.
3. CHAQUE monde DOIT avoir sa palette de couleurs et son décor (voir spec `ambiance-visuelle-et-sonore`).

### Exigence 3 : présentation des nouveaux obstacles

**Histoire :** En tant que joueur, je veux comprendre un nouvel obstacle avant d'être puni.

#### Critères d'acceptation

1. LA première fois qu'un type d'obstacle apparaît dans la campagne, LE JEU DOIT afficher une courte indication avant lui, par exemple « Vitre : Pierre ou Métal ».
2. PENDANT cette première rencontre, LE JEU DOIT ralentir le temps (50 %) jusqu'à ce que la balle passe l'obstacle ou meure.
3. L'indication NE DOIT PAS réapparaître une fois l'obstacle passé avec succès.
4. LES indications DOIVENT pouvoir être réactivées dans les réglages.

### Exigence 4 : étoiles

**Histoire :** En tant que joueur, je veux des défis en plus de finir le niveau, pour rejouer les niveaux.

#### Critères d'acceptation

1. UN niveau DOIT donner jusqu'à 3 étoiles :
   - 1 étoile : finir le niveau ;
   - 2 étoiles : finir en ramassant au moins 70 % des pièces ;
   - 3 étoiles : finir en ramassant au moins 70 % des pièces sans utiliser de carte.
2. LE JEU DOIT garder le meilleur résultat d'étoiles par niveau.
3. L'écran de victoire DOIT montrer les étoiles gagnées et les conditions manquées.

### Exigence 5 : déblocage

**Histoire :** En tant que joueur, je veux avancer dans la campagne à mon rythme.

#### Critères d'acceptation

1. AU premier lancement, SEUL le niveau 1 du monde 1 DOIT être ouvert.
2. QUAND le joueur finit un niveau, LE niveau suivant DOIT s'ouvrir.
3. UN monde DOIT s'ouvrir quand le dernier niveau du monde précédent est fini.
4. LE mode infini DOIT s'ouvrir quand le monde 1 est fini.
5. LA progression de la campagne DOIT être sauvegardée avec le reste (migration de la sauvegarde).

### Exigence 6 : mode infini

**Histoire :** En tant que joueur, je veux un mode sans fin pour battre mon record.

#### Critères d'acceptation

1. LE mode infini DOIT utiliser une graine différente à chaque partie.
2. LA difficulté DOIT augmenter avec la distance : vitesse, densité, puis paires et zones combinées.
3. LE mode infini DOIT faire défiler les ambiances des mondes tous les 1 000 m.
4. LE meilleur score du mode infini DOIT être sauvegardé et affiché.

### Exigence 7 : écrans

**Histoire :** En tant que joueur, je veux naviguer vite entre les niveaux.

#### Critères d'acceptation

1. LE menu DOIT proposer : Campagne, Infini (verrouillé tant que le monde 1 n'est pas fini), Cartes, Réglages.
2. L'écran de campagne DOIT montrer les mondes, et dans chaque monde les niveaux avec leurs étoiles et leur verrou.
3. L'écran de victoire DOIT proposer : niveau suivant, rejouer, retour.
4. LANCER un niveau depuis l'écran de campagne DOIT prendre moins d'1 seconde.

### Exigence 8 : réglages

**Histoire :** En tant que joueur, je veux régler le jeu selon mes préférences.

#### Critères d'acceptation

1. L'écran Réglages DOIT contenir au moins : réactiver les indications, réinitialiser la progression (avec confirmation).
2. LES réglages DOIVENT être sauvegardés.
3. LA spec `ambiance-visuelle-et-sonore` y ajoute son, musique, vibrations et qualité graphique.
