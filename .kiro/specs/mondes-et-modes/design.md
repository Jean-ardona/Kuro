# Design : mondes et modes

## Vue d'ensemble

Les niveaux sont des **données** qui paramètrent le moteur de génération existant. Aucun niveau n'est dessiné à la main : la graine plus les réglages suffisent à produire une piste identique à chaque partie. Cela garde le contenu léger et permet de valider tous les niveaux automatiquement.

## Données

```ts
type WorldId = 'hills' | 'river' | 'forge' | 'chaos';

interface WorldDef {
  id: WorldId;
  name: string;                 // « Les Collines »
  introduces: ObstacleKind[] | ZoneKind[]; // obstacles présentés dans ce monde
  theme: ThemeId;               // palette + décor (spec ambiance)
  levels: LevelDef[];
}

interface LevelDef {
  id: string;                   // 'hills-1'
  seed: number;
  length: number;               // mètres
  speed: { start: number; max: number; acceleration: number };
  terrain: { hilliness: number; curves: number }; // 0 à 1
  density: number;              // multiplicateur de l'espace entre patterns
  patterns: Partial<Record<PatternId, number>>;   // poids, absents = interdits
}
```

Le fichier `game/levels.ts` contient les 4 mondes et 24 niveaux. Le mode infini est décrit par une fonction `endlessConfig(distance)` qui renvoie les mêmes réglages en fonction de la distance parcourue.

## Changements dans le moteur

- `generator.ts` reçoit un `GenerationConfig` (patterns autorisés, poids, densité) au lieu de constantes. Le mode infini et les niveaux passent par la même fonction.
- Le générateur de terrain reçoit `hilliness` et `curves`.
- Pour un niveau, la génération s'arrête à `length` et place la ligne d'arrivée, suivie de 40 m de piste plate pour la décélération.
- La simulation émet un événement `finished` quand `s ≥ length`.

## Présentation des obstacles

- `SaveData.seenObstacles: ObstacleKind[]` liste les obstacles déjà passés avec succès.
- Le générateur marque le premier obstacle d'un type donné dans un niveau (`firstOfKind`).
- Si ce type n'est pas dans `seenObstacles`, la boucle de jeu active un ralenti à 50 % à 30 m de l'obstacle, et l'interface affiche l'indication lue dans `rules.ts`. Le ralenti s'arrête quand l'obstacle est derrière la balle.

## Étoiles

- Le niveau connaît son nombre total de pièces à la génération.
- La simulation compte les pièces ramassées et les cartes utilisées.
- `computeStars(result, level)` : fonction pure testée.
- `SaveData.levels: Record<string, { stars: 0 | 1 | 2 | 3 }>`.

## Sauvegarde

Nouvelle version de `SaveData` avec `levels`, `seenObstacles`, `endlessBest`, `settings.hints`. Une migration depuis la version précédente reprend `bestScore` comme `endlessBest`.

## Navigation

Les écrans sont gérés par un petit état `screen` dans un store (pas de routeur) : `menu`, `campaign`, `cards`, `settings`, `playing`, `victory`, `dead`. La scène 3D reste montée entre les écrans : seul l'état de la partie est réinitialisé, ce qui permet de relancer en moins d'1 seconde.

## Stratégie de test

- Pour chacun des 24 niveaux : génération déterministe, tous les patterns valides selon `validate()`, durée estimée entre 40 et 90 s, aucun obstacle non présenté dans le monde ou les précédents.
- `computeStars` : tous les cas.
- Déblocage : niveau suivant, monde suivant, mode infini.
- `endlessConfig` : difficulté croissante, jamais au-delà des limites de vitesse.
- Migration de la sauvegarde.
