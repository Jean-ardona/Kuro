# Design : cœur du jeu

## Vue d'ensemble

Le jeu est séparé en deux couches :
- **Simulation** (`src/game/`) : TypeScript pur. Elle connaît la piste, la balle, les obstacles et les règles. Elle avance avec `step(state, dt, actions)`. Elle est testée avec Vitest.
- **Rendu et interface** (`src/render/`, `src/ui/`) : React Three Fiber lit l'état de la simulation à chaque frame et déplace les objets Three.js. React DOM affiche le HUD et les menus.

```
gestes/clavier ──► input/ ──► file d'actions
                                   │
useFrame (render/GameLoop) ──► game/simulation.step(state, dt, actions)
        │                                 │
        ├── met à jour les objets 3D ◄────┘ (lecture seule de l'état)
        └── toutes les 100 ms ──► state/runStore (zustand) ──► ui/Hud
```

## Le prototype

Le prototype est déplacé dans `prototype/` (exclu du build et des tests) et sert de référence. On réutilise ses idées :
- gestes déclenchés pendant le mouvement (`input.ts`) ;
- messages de mort pédagogiques ;
- couleurs du monde liées à la matière.

On ne réutilise pas son rendu : il créait un mesh React par objet et redessinait l'arbre React à chaque ramassage de pièce, ce qui causait les saccades sur téléphone.

## La piste

### Repère

Une position sur la piste est décrite par :
- `s` : distance le long de la piste, en mètres (abscisse curviligne) ;
- `x` : décalage latéral (voies à −1,4 / 0 / +1,4) ;
- `y` : hauteur au-dessus de la surface de la piste.

Le module `path.ts` convertit `(s, x, y)` en position 3D avec un repère local en chaque point :
- `T` : tangente (avec l'inclinaison de la pente) ;
- `R` : droite, horizontale, perpendiculaire à la direction ;
- `U` : haut de la piste, `U = R × T`.

### Profil de hauteur

`s` est la distance horizontale le long de la piste. La hauteur `h(s)` est faite de segments dont la pente varie linéairement (arcs de parabole, cas particulier de la courbe d'Hermite) : hauteur et pente sont continues, et la pente maximale est celle des raccords. Chaque section commence et finit à plat. Les virages verticaux des bosses et des crêtes sont courts (quelques mètres), pour faire décoller à la vitesse voulue.

Le générateur de terrain (`terrain.ts`) enchaîne des **sections** :
| Section | Description |
|---|---|
| `flat` | Plat, 20 à 60 m |
| `rise` | Montée progressive |
| `descent` | Descente progressive |
| `bump` | Bosse courte, peut faire décoller la balle à grande vitesse |
| `crest` | Montée puis descente franche : saut garanti au-dessus d'une vitesse donnée |

La pente reste ≤ 30 % par construction. Pour l'eau et la lave, un plat d'au moins 35 m revient au moins tous les 200 m environ ; `path.findFlat` le trouve sans changer la forme de la piste.

### Virages

Le cap `ψ(s)` (direction horizontale) alterne lignes droites et virages à courbure en cloche, avec `|κ| ≤ 1/60` et `|ψ| ≤ 0,6 rad` (la piste ne revient pas sur elle-même). La position horizontale est obtenue en intégrant le cap.

### Échantillonnage

La piste est échantillonnée tous les 0,5 m dans un tampon circulaire (`Float64Array`, 512 m) qui contient pour chaque échantillon : position, direction `R`, pente, courbure verticale `h''`. `T` et `U` se déduisent de `R` et de la pente à la lecture. Les lectures entre deux échantillons sont interpolées linéairement. On ne calcule jamais la piste à la volée dans la boucle de rendu.
### Précision sur les longues parties

Les flottants 32 bits du GPU perdent en précision loin de l'origine. Tous les 1 000 m, on applique un **recentrage** : on soustrait un décalage à toutes les positions monde (piste, objets, caméra). La simulation reste en `s`, qui ne pose pas de problème en 64 bits.

## La balle

### État

```ts
interface BallState {
  s: number;          // distance le long de la piste
  x: number;          // décalage latéral actuel
  lane: 0 | 1 | 2;    // voie visée
  y: number;          // hauteur au-dessus de la piste
  vy: number;         // vitesse verticale (repère monde, axe vertical)
  speed: number;      // vitesse le long de la piste
  grounded: boolean;
  material: Material;
  alive: boolean;
}
```

### Vitesse

- Vitesse de base : `v₀(t) = min(32, 14 + 0,35·t)`.
- Effet de pente : `speed += −g·sin(θ)·k·dt` (k ≈ 0,4), puis rappel vers `v₀` et limite à ±15 % de `v₀`.

### Saut et gravité

- Gravité : 40 m/s².
- Vitesses de saut : Pierre 8,3, Métal 10, Bois 11,8 m/s. Hauteurs max : 0,86 m, 1,25 m, 1,74 m.
- Haute barrière : 1,0 m. La Pierre ne peut pas la franchir.

### Décollage sur les crêtes

Au sol, la balle suit la piste. Sa vitesse verticale « imposée » est `v·h'(s)` et son accélération verticale `v²·h''(s)`. Si `v²·h''(s) < −g`, la piste descend plus vite que la gravité : la balle décolle avec `vy = v·h'(s)`.

En l'air, on intègre la hauteur monde : `Y += vy·dt`, `vy −= g·dt`. On en déduit `y = Y − h(s)`. Atterrissage quand `y ≤ 0` et que la piste existe sous la balle.

Ce calcul est fait à pas fixe (1/120 s, avec accumulateur) pour un comportement identique quel que soit le fps.

## Obstacles et règles

### Données

```ts
type ObstacleKind = 'pillar' | 'barrier' | 'highBarrier' | 'glass' | 'electric';
type ZoneKind = 'water' | 'lava' | 'gap';

interface Obstacle { id: number; kind: ObstacleKind; s: number; lanes: number[]; broken: boolean }
interface Zone { id: number; kind: ZoneKind; s0: number; s1: number }
```

### Règles (`rules.ts`)

Une fonction pure, testée de façon exhaustive (tous les obstacles × toutes les matières × en l'air ou non) :

```ts
type Outcome = { result: 'pass' } | { result: 'break' } | { result: 'die'; reason: DeathReason };
function resolveObstacle(kind: ObstacleKind, material: Material, y: number): Outcome;
function resolveZone(kind: ZoneKind, material: Material, grounded: boolean): Outcome;
```

Le tableau des matières du GDD est codé une seule fois dans `rules.ts` sous forme de données. Le HUD, le menu et les messages de mort le lisent depuis là.

## Génération des obstacles

### Patterns

Un pattern est une petite séquence d'obstacles avec sa longueur, son poids et ses conditions :

```ts
interface PatternDef {
  id: string;
  weight: number;
  minDistance: number;          // distance parcourue avant apparition (ex. 300 m pour les paires)
  needsFlat?: boolean;          // eau, lave
  build(ctx: PatternContext): PatternPiece[];
}
```

Liste de départ : obstacle seul (vitre, électricité, haute barrière, barrière basse), piliers, trou, eau, lave, les 3 paires, piliers + barrière.

### Validation d'équité

Avant de poser un pattern, `validate()` (`validate.ts`) vérifie :
1. **Solvabilité** : une suite de matières passe tout, avec au plus 2 taps entre deux obstacles (un tap ≥ 0,12 s).
2. **Temps de réaction** : au moins 0,45 s entre deux obstacles, 0,75 s entre deux sauts.
3. **Visibilité** : aucun obstacle dans les 0,8 s après une crête ou une bosse (1,3 s avant un saut), et une ligne de vue dégagée entre la caméra et l'obstacle 0,8 s à l'avance.
4. **Terrain** : eau et lave sur pente < 3 %, pas de trou en montée.
5. **Sauts** : le relief change la hauteur des sauts, donc le saut est simulé. Chaque matière prévue doit passer au moment habituel (±40 ms), et la Pierre ne doit pas passer une haute barrière.

Si le terrain refuse un pattern, le générateur le décale de quelques mètres, puis en essaie un autre. Après 5 échecs, il laisse un tronçon vide de 12 m. Le résultat ne dépend que de la graine.

Un test fait jouer un joueur automatique sur la simulation : il ne doit jamais mourir.
### Aléatoire

`rng.ts` fournit un générateur seedé (mulberry32) avec `next()`, `range(a, b)`, `int(a, b)`, `pick()`, `weighted()`. Le terrain et les obstacles utilisent des générateurs dérivés de la même graine, pour que changer l'un ne change pas l'autre.

## Rendu

### Boucle

`render/GameLoop.tsx` contient le seul `useFrame` qui appelle `step`. Chaque élément 3D est une « vue » (`trackView.ts`, `ballView.ts`…) avec `update`, `reset` et `dispose`, appelée dans le même ordre à chaque frame. React ne se re-rend pas pendant la partie.

### Piste

- Découpée en **tronçons de 32 m**. Chaque tronçon est une `BufferGeometry` en ruban (2 bords + rebords latéraux) construite à partir des échantillons, avec des UV `u = x/largeur` et `v = s/2` pour que la texture de quadrillage se répète tous les 2 m.
- Le quadrillage est une petite texture générée en canvas (lignes de voies + ligne transversale).
- Les trous sont des tronçons interrompus. L'eau et la lave sont des tronçons avec un autre matériau, légèrement plus bas.
- Un ruban plus large et plus bas, à la même forme, sert de sol de chaque côté (le terrain).
- Les tronçons sont recyclés dans un pool (environ 8 actifs) : on réécrit leurs attributs au lieu de créer de nouveaux objets.

### Objets

- Un `InstancedMesh` par type (pilier, barrière, haute barrière, vitre, poteau, barres électriques, pièce, et chaque type de décor), avec une capacité fixe.
- Un objet ramassé ou cassé est caché en mettant l'échelle de son instance à 0.
- Les pièces tournent en mettant à jour les matrices des seules instances visibles.

### Balle

- `IcosahedronGeometry` en flat shading, `MeshStandardMaterial` (seul matériau coûteux), carte d'environnement générée localement (`RoomEnvironment`) pour les reflets du Métal.
- Ombre : un disque avec une texture de dégradé radial, posé sur la piste sous la balle, qui rétrécit et s'efface avec la hauteur.

### Caméra

- Position cible : `P(s − 4,4) + U·2,5 + R·(0,75·x)`. Point visé : `P(s + 9) + U·0,8 + R·(0,5·x)`.
- Lissage exponentiel (amortissement indépendant du fps) sur la position et le point visé.
- FOV : 70° en portrait, 60° en paysage, plus `12° × (v − 14) / 18`.
- Le paramètre exact est ajusté au playtest, les valeurs sont dans `config.ts`.

## État partagé

- `state/runStore.ts` (zustand) : `status` (`menu`, `playing`, `paused`, `dead`), score, pièces, matière, raison de mort. Mis à jour par la boucle au plus toutes les 100 ms, et immédiatement pour les changements de matière et la mort.
- `state/saveStore.ts` : meilleur score, sauvegardé via `platform/storage.ts` (`localStorage` pour l'instant, Capacitor Preferences dans la spec `publication-mobile`).

## Entrées

`input/gestures.ts` reprend la logique du prototype avec une fonction pure de classification `classify(start, current, elapsedMs): Action | null`, testée unitairement. Les seuils sont dans `config.ts`.

## Gestion des erreurs

- Si WebGL n'est pas disponible, afficher un message clair au lieu d'un écran vide.
- Si la sauvegarde est illisible, repartir de valeurs par défaut sans planter.
- Un `dt` supérieur à 0,1 s (retour d'arrière-plan, gros ralentissement) est limité pour éviter de traverser les obstacles.

## Stratégie de test

Tests Vitest sur `src/game/` et `src/input/` :
- `rng` : déterminisme, distribution de `weighted`.
- `path` : continuité de la hauteur et de la pente, pente ≤ 30 %, repère orthonormé, rayon de virage ≥ 60 m.
- `rules` : tableau complet obstacles × matières.
- `simulation` : hauteur de saut par matière, décollage sur une crête et pas sur une bosse lente, chute dans un trou, ramassage de pièces, vitre cassée, accélération en descente.
- `generator` : pour 1 000 graines et 3 km chacune, tous les patterns sont valides selon `validate()`, la proportion d'eau et de lave reste sous 15 %, la génération est déterministe.
- `gestures` : tap, glissements dans les 4 directions, seuils.

Le rendu est vérifié à la main sur téléphone avec `npm run preview` et l'affichage `?debug`.
