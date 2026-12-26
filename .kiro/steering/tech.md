---
inclusion: always
---

# Technique

## Stack

- **TypeScript** strict, **React 19**, **Vite**.
- **Three.js** via **@react-three/fiber** pour la 3D.
- **zustand** pour l'état partagé entre le jeu et l'interface.
- **Vitest** pour les tests de la logique du jeu.
- **Capacitor** pour l'application Android (spec `publication-mobile`).
- Pas de moteur physique : la physique est simple et écrite à la main pour rester prévisible et rapide.

N'ajoute pas de dépendance sans expliquer pourquoi et sans l'accord de l'utilisateur.

## Commandes

| Commande | Usage |
|---|---|
| `npm run dev` | Développement, accessible depuis le téléphone sur le même Wi-Fi |
| `npm test` | Tests Vitest (une seule exécution, pas de mode watch) |
| `npm run build` | Vérification TypeScript + build de production |
| `npm run preview` | Sert le build de production, à utiliser pour juger les performances sur téléphone |

Une tâche n'est terminée que si `npm test` et `npm run build` passent.

## Règles de performance (leçons du prototype)

Le prototype avait des saccades sur téléphone. Ces règles sont obligatoires :
- **Aucune mise à jour d'état React à chaque frame.** La boucle de jeu tourne dans `useFrame` et modifie les objets Three.js directement. React ne se met à jour que pour des événements rares (score affiché au plus 10 fois par seconde, changement de matière, mort).
- **Pas d'ombres temps réel.** Une ombre simple (disque semi-transparent) sous la balle.
- **Matériaux légers** : `MeshLambertMaterial` ou `MeshBasicMaterial` partout, sauf la balle.
- **Instanciation** (`InstancedMesh`) pour tout ce qui se répète : décor, pièces, obstacles identiques.
- **Géométries et matériaux partagés**, créés une seule fois.
- **Pas d'allocation dans la boucle de jeu** (pas de `new`, `filter`, `map` par frame). Réutiliser des objets.
- **Résolution plafonnée** : `dpr` maximum 1,5.
- Objectif : moins de 150 draw calls par frame.

## Architecture

- La logique du jeu (`src/game/`) est du TypeScript pur, sans import de React ni de Three.js. Elle est testable avec Vitest.
- Le rendu (`src/render/`) lit l'état de la simulation et l'affiche. Il ne contient pas de règles du jeu.
- Toute génération aléatoire passe par un générateur seedé (`src/game/rng.ts`), jamais `Math.random()` dans `src/game/`.
