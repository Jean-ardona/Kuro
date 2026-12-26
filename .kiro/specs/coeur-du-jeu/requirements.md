# Exigences : cœur du jeu

## Introduction

Cette spec couvre la boucle de jeu jouable de bout en bout : une balle qui dévale une piste unique à 3 voies avec des collines, les 3 matières, les obstacles, les pièces, le score, la caméra et les écrans de base (menu, partie, mort). Elle remplace le prototype.

Hors périmètre (autres specs) : cartes et progression, mondes et niveaux, ambiance visuelle et sonore complète, publication Android.

Les règles de jeu de référence sont dans `GDD.md`.

## Exigences

### Exigence 1 : contrôles

**Histoire :** En tant que joueur, je veux contrôler la balle avec des gestes simples d'une main, pour jouer sans réfléchir aux commandes.

#### Critères d'acceptation

1. QUAND le joueur glisse le doigt vers la gauche ou la droite sur au moins 25 px, LE JEU DOIT déplacer la balle d'une voie dans cette direction, sans attendre que le doigt se lève.
2. SI la balle est déjà sur la voie la plus à gauche (ou à droite), ALORS LE JEU DOIT ignorer un glissement vers ce côté.
3. QUAND le joueur glisse vers le haut ET que la balle touche la piste, LE JEU DOIT faire sauter la balle avec la force de saut de sa matière.
4. QUAND le joueur tape l'écran (moins de 250 ms et moins de 15 px de déplacement), LE JEU DOIT passer à la matière suivante du cycle Pierre → Bois → Métal → Pierre.
5. QUAND le joueur glisse vers le bas, LE JEU DOIT émettre l'action « carte » (utilisée par la spec `cartes-et-progression`, sans effet ici).
6. LE JEU DOIT appliquer une action au plus tard à la frame qui suit le geste.
7. LE JEU DOIT accepter au clavier : flèches gauche/droite (voie), flèche haut (saut), Espace (matière), flèche bas (carte).
8. LE JEU DOIT ignorer les gestes faits sur un bouton de l'interface.

### Exigence 2 : piste unique à collines

**Histoire :** En tant que joueur, je veux une piste qui monte et descend, pour que la course soit variée et donne des sensations.

#### Critères d'acceptation

1. LE JEU DOIT générer une piste continue unique, sans embranchement, de 3 voies.
2. LA piste DOIT monter, descendre et former des bosses, avec une hauteur et une pente continues (pas de marche ni de cassure).
3. LA pente de la piste NE DOIT PAS dépasser 30 % (environ 17°).
4. LA piste PEUT tourner doucement à gauche ou à droite, avec un rayon de virage d'au moins 60 m.
5. LE JEU DOIT générer la piste au moins 150 m devant la balle et supprimer ce qui est à plus de 30 m derrière.
6. LA forme de la piste DOIT être entièrement déterminée par une graine (seed) : la même graine donne la même piste.

### Exigence 3 : mouvement de la balle

**Histoire :** En tant que joueur, je veux une balle rapide et réactive, pour ressentir de la vitesse.

#### Critères d'acceptation

1. LA balle DOIT avancer seule le long de la piste.
2. LA vitesse de base DOIT commencer à 14 m/s et augmenter progressivement jusqu'à 32 m/s.
3. PENDANT QUE la balle descend une pente, LE JEU DOIT augmenter légèrement sa vitesse ; PENDANT QU'elle monte, le jeu DOIT la diminuer légèrement. L'écart avec la vitesse de base NE DOIT PAS dépasser ±15 %.
4. QUAND la balle change de voie, LE JEU DOIT atteindre la nouvelle voie en moins de 0,15 s.
5. LA hauteur maximale du saut DOIT dépendre de la matière : Pierre plus basse que la haute barrière, Métal et Bois plus hautes, Bois la plus haute.
6. QUAND la balle passe une crête assez vite pour que la piste descende plus vite que la gravité ne la ramène, LE JEU DOIT la faire décoller naturellement et suivre une trajectoire balistique.
7. QUAND une balle en l'air retrouve la surface de la piste, LE JEU DOIT la faire atterrir, y compris sur une pente.
8. SI la balle est au-dessus d'un trou et descend sous la piste de plus de 0,35 m, ALORS LE JEU DOIT considérer qu'elle tombe et terminer la partie après sa chute.
9. LA balle DOIT tourner visuellement en fonction de la distance parcourue.

### Exigence 4 : matières

**Histoire :** En tant que joueur, je veux changer instantanément la matière de ma balle, pour réagir aux obstacles.

#### Critères d'acceptation

1. LA partie DOIT commencer en Pierre.
2. QUAND la matière change, LE JEU DOIT appliquer la nouvelle règle immédiatement, dans la même frame.
3. QUAND la matière change, LA balle DOIT changer d'apparence (couleur, brillance) en moins de 0,1 s et faire un petit effet de rebond visuel.
4. LE HUD DOIT afficher en permanence la matière actuelle et la suivante du cycle.
5. LE JEU DOIT autoriser un changement de matière en l'air.

### Exigence 5 : obstacles et règles des matières

**Histoire :** En tant que joueur, je veux des obstacles que plusieurs matières peuvent passer, pour avoir à choisir et réfléchir vite.

#### Critères d'acceptation

1. LE JEU DOIT appliquer le tableau des obstacles du GDD :
   - Vitre : Pierre et Métal la cassent, le Bois meurt.
   - Électricité : Pierre et Bois passent, le Métal meurt.
   - Haute barrière : seules les matières qui sautent assez haut passent (Bois, Métal), en sautant.
   - Eau : seul le Bois passe.
   - Lave : seul le Métal passe.
2. LE JEU DOIT gérer les obstacles neutres : pilier (bloque 1 ou 2 voies), barrière basse (à sauter), trou (à sauter).
3. QUAND une balle en Pierre ou en Métal touche une vitre, LE JEU DOIT casser la vitre, ajouter un bonus de score et jouer un effet d'éclats.
4. L'eau et la lave DOIVENT occuper toute la largeur de la piste sur une longueur que la balle ne peut pas franchir en sautant.
5. L'eau et la lave DOIVENT être rares : au plus 15 % des patterns.
6. QUAND la balle meurt, LE JEU DOIT afficher la raison et la matière qui aurait passé, par exemple « Le Bois ne casse pas le verre. Passe en Pierre ou en Métal. ».
7. Chaque type d'obstacle DOIT avoir une forme et une couleur distinctes, reconnaissables à 40 m.

### Exigence 6 : génération juste des obstacles

**Histoire :** En tant que joueur, je veux que chaque mort soit de ma faute, pour avoir envie de réessayer.

#### Critères d'acceptation

1. LE JEU DOIT générer les obstacles par patterns (obstacle seul, paire, zone d'eau ou de lave, piliers), choisis selon des poids.
2. Chaque pattern généré DOIT avoir au moins une solution avec au plus 2 changements de matière entre deux obstacles consécutifs.
3. Deux obstacles consécutifs DOIVENT être séparés d'au moins 0,45 s de trajet à la vitesse maximale prévue à cet endroit.
4. LE JEU NE DOIT PAS placer d'obstacle dans les 0,8 s de trajet qui suivent une crête.
5. LE JEU NE DOIT placer l'eau et la lave que sur des parties de piste dont la pente reste sous 3 %.
6. LE JEU NE DOIT PAS placer un trou sur une montée.
7. Les 300 premiers mètres DOIVENT ne contenir que des obstacles seuls ; les paires arrivent ensuite.
8. LA génération DOIT être déterminée par la graine.

### Exigence 7 : pièces et score

**Histoire :** En tant que joueur, je veux un score et des pièces, pour mesurer mes progrès.

#### Critères d'acceptation

1. LE JEU DOIT placer des lignes de pièces sur les voies, uniquement à des endroits atteignables.
2. QUAND la balle touche une pièce, LE JEU DOIT la ramasser et incrémenter le compteur de la partie.
3. LE score DOIT être la distance parcourue en mètres plus les bonus (vitres cassées).
4. LE JEU DOIT enregistrer le meilleur score sur l'appareil et le conserver après redémarrage.

### Exigence 8 : caméra

**Histoire :** En tant que joueur, je veux une vue basse et proche comme dans Rolling Ball 3D, pour ressentir la vitesse.

#### Critères d'acceptation

1. LA caméra DOIT être placée bas et près derrière la balle, la balle occupant la partie basse de l'écran.
2. EN mode portrait, les 3 voies DOIVENT être visibles à 10 m devant la balle.
3. LA caméra DOIT suivre les montées, descentes et virages avec un lissage, sans à-coups.
4. LE champ de vision DOIT s'élargir avec la vitesse (de 0 à +12°).
5. LA piste DOIT afficher un quadrillage (lignes de voies et lignes transversales) qui défile.

### Exigence 9 : boucle de partie

**Histoire :** En tant que joueur, je veux enchaîner les parties sans attendre.

#### Critères d'acceptation

1. AU lancement, LE JEU DOIT afficher un menu avec un bouton « Jouer » et le meilleur score.
2. QUAND la balle meurt, LE JEU DOIT arrêter la balle et afficher l'écran de mort (raison, score, record, pièces, bouton « Rejouer »).
3. QUAND le joueur appuie sur « Rejouer », UNE nouvelle partie DOIT démarrer en moins d'1 seconde.
4. QUAND l'onglet ou l'application passe en arrière-plan pendant une partie, LE JEU DOIT se mettre en pause, puis afficher un bouton « Reprendre » au retour.
5. LE HUD DOIT afficher le score, les pièces et la matière, sans gêner la vue de la piste.

### Exigence 10 : performance

**Histoire :** En tant que joueur sur téléphone, je veux un jeu fluide, sans saccades.

#### Critères d'acceptation

1. LE JEU DOIT viser 60 fps sur un téléphone Android milieu de gamme, avec le build de production.
2. LE JEU NE DOIT PAS dépasser 150 draw calls par frame.
3. LA boucle de jeu NE DOIT PAS déclencher de rendu React à chaque frame. Le HUD est mis à jour au plus 10 fois par seconde.
4. LA boucle de jeu NE DOIT PAS allouer de nouveaux objets à chaque frame.
5. LE JEU DOIT limiter la résolution de rendu à un ratio de 1,5.
6. QUAND l'URL contient `?debug`, LE JEU DOIT afficher les fps et le nombre de draw calls.
7. LA précision des positions NE DOIT PAS se dégrader sur une longue partie (au-delà de 10 km).
