# Exigences : ambiance visuelle et sonore

## Introduction

Cette spec donne au jeu son identité : le monde miniature (direction A), le monde qui réagit à la matière (direction B), les effets qui rendent chaque action satisfaisante, les sons, la musique et les vibrations. Tout doit rester dans le budget de performance de `.kiro/steering/tech.md`.

Prérequis : la spec `mondes-et-modes` est terminée (les thèmes sont liés aux mondes).

## Exigences

### Exigence 1 : monde miniature (A)

**Histoire :** En tant que joueur, je veux un style visuel qui ne ressemble pas aux autres jeux de balle.

#### Critères d'acceptation

1. LE décor DOIT ressembler à une maquette : objets low-poly, couleurs douces, proportions de jouet.
2. CHAQUE monde DOIT avoir son jeu de décor :
   - Les Collines : maisons, sapins, rochers, clôtures ;
   - La Rivière : roseaux, ponts, moulins, rochers mouillés ;
   - La Forge : cheminées, enclumes, tas de charbon, rails ;
   - Le Chaos : un mélange des trois, avec des objets flottants.
3. LE décor DOIT suivre la forme de la piste (collines, virages) et ne jamais la recouvrir.
4. LE décor DOIT être composé de modèles instanciés (au plus 12 types de modèles par monde).
5. EN qualité haute, LE JEU DOIT appliquer un flou sur le haut et le bas de l'écran (effet tilt-shift). En qualité basse, cet effet DOIT être désactivé.

### Exigence 2 : le monde réagit à la matière (B)

**Histoire :** En tant que joueur, je veux sentir le changement de matière dans tout le monde, pas seulement sur la balle.

#### Critères d'acceptation

1. QUAND la matière change, LE ciel, le brouillard, le sol et la lumière DOIVENT passer aux teintes de la matière en moins de 0,3 s.
2. LES teintes DOIVENT se combiner avec la palette du monde (la Forge en Bois reste reconnaissable comme la Forge).
3. CHAQUE matière DOIT émettre ses particules en roulant : poussière (Pierre), feuilles (Bois), étincelles (Métal).
4. LES particules DOIVENT utiliser un seul système de particules instancié, avec au plus 200 particules visibles.

### Exigence 3 : retours visuels

**Histoire :** En tant que joueur, je veux que chaque action soit satisfaisante.

#### Critères d'acceptation

1. QUAND la matière change, LA balle DOIT faire un effet d'écrasement et de rebond.
2. QUAND une vitre casse, LE JEU DOIT afficher des éclats et secouer légèrement la caméra.
3. QUAND la balle atterrit après un saut ou une crête, LE JEU DOIT afficher un petit nuage et écraser la balle brièvement.
4. AU-DELÀ de 26 m/s, LE JEU DOIT afficher des lignes de vitesse sur les bords de l'écran.
5. QUAND la balle meurt, LE JEU DOIT afficher un effet propre à la cause (éclaboussure, flammes, décharge, choc) et ralentir le temps 0,4 s avant l'écran de mort.
6. QUAND une pièce est ramassée, LA pièce DOIT disparaître avec un petit éclat.

### Exigence 4 : sons

**Histoire :** En tant que joueur, je veux entendre la matière de ma balle.

#### Critères d'acceptation

1. LE JEU DOIT jouer un son de roulement en boucle propre à chaque matière, dont le volume et la hauteur suivent la vitesse.
2. LE JEU DOIT jouer un son pour : changement de matière, saut, atterrissage, vitre cassée, pièce, carte ramassée, carte utilisée, chaque type de mort, ligne d'arrivée.
3. LE son des pièces ramassées à la suite DOIT monter d'un demi-ton à chaque pièce, puis revenir à la normale après 1 s sans pièce.
4. LE roulement DOIT se couper quand la balle est en l'air.
5. TOUS les sons DOIVENT être sous une licence qui autorise l'usage commercial, avec leur source notée dans `CREDITS.md`.

### Exigence 5 : musique

**Histoire :** En tant que joueur, je veux une musique qui change avec la matière.

#### Critères d'acceptation

1. LA musique de partie DOIT être composée de 3 pistes synchronisées : percussions (Pierre), cordes (Bois), synthé (Métal).
2. QUAND la matière change, LA piste de la matière DOIT monter et les autres baisser en 0,2 s, sans décalage de tempo.
3. LE menu DOIT avoir sa propre musique calme.
4. LA musique DOIT être sous une licence qui autorise l'usage commercial, notée dans `CREDITS.md`.

### Exigence 6 : vibrations

**Histoire :** En tant que joueur sur téléphone, je veux sentir les événements importants.

#### Critères d'acceptation

1. LE JEU DOIT faire vibrer brièvement le téléphone pour : vitre cassée, atterrissage d'une crête, carte utilisée.
2. LE JEU DOIT faire une vibration plus forte à la mort.
3. LES vibrations DOIVENT pouvoir être désactivées.

### Exigence 7 : réglages et qualité

**Histoire :** En tant que joueur, je veux adapter le jeu à mon téléphone et à mes préférences.

#### Critères d'acceptation

1. L'écran Réglages DOIT ajouter : volume des effets, volume de la musique, vibrations, qualité (basse, haute, automatique).
2. EN qualité automatique, LE JEU DOIT passer en qualité basse si la moyenne descend sous 50 fps pendant 3 s.
3. LA qualité basse DOIT désactiver le tilt-shift, diviser les particules par 2 et limiter `dpr` à 1.
4. LE son NE DOIT démarrer qu'après la première interaction du joueur (règle des navigateurs et du mobile).

### Exigence 8 : performance

**Histoire :** En tant que joueur, je veux que tout ça ne ralentisse pas le jeu.

#### Critères d'acceptation

1. AVEC toute l'ambiance active en qualité haute, LE JEU DOIT respecter le budget de `tech.md` (moins de 150 draw calls, 60 fps visés).
2. LE poids total des sons et de la musique DOIT rester sous 8 Mo.
