# Kinetic Drift (dépôt Kuro) : reprise du projet

Lis ce fichier en premier. Réponds en français. Textes, commentaires et documents en français ; code en anglais.

## Le jeu
Balle 3D sur une piste à 3 voies (React, react-three-fiber, TypeScript, Vite, zustand).
Le jeu s’appelle Kinetic Drift.
Commandes : glisser gauche/droite (voie), haut (saut). Le tap ne fait rien.
La partie commence dans le monde Métal. Tous les 300 m, un portail mène au hasard vers un autre monde, jamais annoncé, et la balle en prend la matière.
Vitre, électricité, haute barrière, eau et lave : deux voies au maximum. Barrière basse et trou : toute la largeur.

Ces règles priment sur `.kiro/specs/` et sur les anciens passages du GDD (changement au tap, cycle des matières, style « maquette miniature »).
La future carte « Prisme » est à repenser.

## Fait
Cœur du jeu et portails (`src/game/worlds.ts`, `src/render/portalView.ts`). Les mondes changent de couleur (`WORLD_LOOK` dans `src/game/config.ts`).
- Décor Métal : ville dans le ciel (tours, plateformes, nuages), dalles blanches et bords bleus lumineux (`src/render/sceneryView.ts`, `src/render/trackView.ts`). Le décor suit la matière de la balle.

## À faire, dans cet ordre, une étape par session
1. Interface : menu, HUD, pause et Game Over avec gros boutons bleus et panneaux (`src/ui/`, `src/index.css`). Pas de boutique ni de bouton « + ».
2. Décor Pierre : ruines, arches, bannières rouges, dalles et herbe.
3. Décor Bois : pont en planches, sapins, falaises, cascades.

Le décor suit la matière de la balle (`game.ball.material`). Formes simples instanciées, 60 fps sur un Android milieu de gamme. Les obstacles restent lisibles.

## Méthode
- Travailler sur une branche, jamais directement sur `main`.
- Avant de finir : `npm test` et `npm run build`.
- Mettre à jour les sections « Fait » et « À faire ».
