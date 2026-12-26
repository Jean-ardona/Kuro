# Document de design (GDD)

Titre : Kinetic Drift

> **Portails (remplace le tap).** La partie commence dans le monde Métal. Tous les 300 m, un portail mène au hasard vers un autre monde, jamais annoncé, et la balle en prend la matière. Vitre, électricité, haute barrière, eau et lave n'occupent que deux voies sur trois. Barrière basse et trou restent sautables sur toute la largeur. Aucun obstacle juste avant ou après un portail. Cette règle prévaut sur les passages ci-dessous qui parlent de changer de matière.

## Concept

Jeu mobile 3D de course. Une balle dévale une **piste unique** à 3 voies qui **monte et descend sur des collines**. Il n'y a pas d'embranchement : le joueur ne choisit jamais entre deux chemins.
Mécanique centrale : la balle change de matière (**Pierre, Bois, Métal**) pour franchir les obstacles. Chaque matière passe certains obstacles et en rate d'autres.

## Piliers

1. **Parties courtes** : moins de 2 minutes, on rejoue en un tap.
2. **Lisible** : chaque obstacle se comprend de loin, en 0,5 seconde.
3. **Nerveux** : vitesse élevée, réponse immédiate aux gestes.
4. **Juste** : aucune mort injuste, tout obstacle est visible assez tôt.
5. **Fluide** : 60 fps visés sur un Android milieu de gamme.

## Contrôles

| Geste | Action |
|---|---|
| Glisser gauche / droite | Changer de voie |
| Glisser vers le haut | Sauter |
| Taper | Changer de matière (cycle Pierre → Bois → Métal → Pierre) |
| Glisser vers le bas | Utiliser une carte |

Un indicateur affiche la matière actuelle et la suivante du cycle.
Sur ordinateur (pour le développement) : flèches gauche/droite, flèche haut, Espace, flèche bas.

## Matières

| Matière | Saut | Sensation |
|---|---|---|
| Pierre | Bas (trop lourde pour la haute barrière) | Lourde, bruit sourd |
| Bois | Haut | Légère, rebondit |
| Métal | Moyen | Rapide, bruit métallique |

## Obstacles

### Obstacles de matière

Chaque matière perd contre exactement un obstacle courant. Aucune matière ne domine.

| Obstacle | Pierre | Bois | Métal | Fréquence |
|---|---|---|---|---|
| Vitre | ✅ la casse | ❌ | ✅ la casse | Courant |
| Électricité | ✅ | ✅ | ❌ conduit le courant | Courant |
| Haute barrière (à sauter) | ❌ saute trop bas | ✅ | ✅ | Courant |
| Eau | ❌ coule | ✅ flotte | ❌ coule | Rare |
| Lave | ❌ fond | ❌ brûle | ✅ résiste | Rare |

La vitre et l'électricité sont trop hautes pour être sautées, même en Bois.

La haute barrière se juge à la hauteur de la balle : sauter en Bois puis passer en Pierre en l'air permet de la franchir (à valider en jouant).

### Obstacles neutres

- **Pilier** : bloque une ou deux voies, il faut changer de voie.
- **Barrière basse** : il faut sauter, toutes les matières y arrivent.
- **Trou** : il faut sauter.

### Paires (le casse-tête)

Deux obstacles proches : il faut trouver la matière qui passe les deux.

| Paire | Seule solution |
|---|---|
| Vitre + Électricité | Pierre |
| Électricité + Haute barrière | Bois |
| Vitre + Haute barrière | Métal |

### Règles de design

1. Lisible de loin : couleur et forme propres à chaque obstacle.
2. Rythme : alterner moments intenses et moments de repos.
3. Aucune mort injuste : temps de réaction minimum garanti, rien de caché derrière une crête.
4. Une paire ne demande jamais plus de 2 taps pour changer de matière.

## Collines

- La piste monte, descend et peut tourner doucement, mais elle reste un seul chemin.
- En haut d'une crête, si la pente redescend vite, la balle **décolle** naturellement. Les collines créent ainsi des sauts.
- Les descentes accélèrent légèrement la balle, les montées la ralentissent légèrement.
- L'eau et la lave n'apparaissent que sur des parties plates.
- Aucun obstacle juste après une crête (le joueur ne le verrait pas).

## Caméra

- Basse et proche derrière la balle, la balle bien visible en bas de l'écran (référence : Rolling Ball 3D).
- Suit les montées et descentes en douceur.
- Le champ de vision s'élargit avec la vitesse pour renforcer la sensation de vitesse.
- Quadrillage sur la piste pour bien sentir la vitesse.

## Cartes

- Ramassées sur la piste, 2 maximum en main.
- Utilisées quand le joueur veut (glisser vers le bas). La carte la plus ancienne part en premier.
- Entre les parties, le joueur choisit son deck (les cartes qui peuvent apparaître) et améliore ses cartes avec ses pièces.

| Carte | Effet |
|---|---|
| Bouclier | Invincible 4 s |
| Prisme | Compte comme les 3 matières à la fois pendant 5 s (carte signature) |
| Ralenti | Temps ralenti 3 s |
| Aimant | Attire les pièces proches pendant 8 s |
| Seconde chance | Passive : à la mort, reprise juste avant l'obstacle |
| Bélier | Détruit tout obstacle touché pendant 3 s |

## Mondes et modes

| Monde | Ce qu'il apprend |
|---|---|
| 1. Les Collines | Voies, saut, collines, vitre, haute barrière |
| 2. La Rivière | Eau, électricité, Bois |
| 3. La Forge | Lave, Métal, paires simples |
| 4. Le Chaos | Toutes les paires, vitesse élevée |

- Chaque monde contient plusieurs niveaux de longueur fixe avec une ligne d'arrivée et jusqu'à 3 étoiles.
- **Mode infini** débloqué après le monde 1 : score et record.

## Direction artistique

- **A. Monde miniature** : la balle est une bille dans un diorama de maquette (maisons, sapins, rochers low-poly). Léger flou sur les bords (tilt-shift) si le téléphone le permet.
- **B. Le monde réagit à la matière** :
  - Pierre : tons sable, poussière, percussions.
  - Bois : tons verts, feuilles qui volent, cordes.
  - Métal : tons bleu acier, étincelles, synthé.

## Technique (résumé)

- React + React Three Fiber + Vite + TypeScript, Capacitor pour Android.
- Leçons du prototype : pas d'ombres temps réel (ombre simple sous la balle), matériaux légers, objets instanciés, aucune mise à jour React à chaque frame, tester les performances sur la version de production.
