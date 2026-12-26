# Design : cartes et progression

## Vue d'ensemble

- Les **cartes** sont des données (`game/cards.ts`). Leurs effets sont appliqués dans la simulation par des minuteries et des « modificateurs » lus par les règles.
- La **progression** est un état sauvegardé (`state/saveStore.ts`) indépendant de la partie en cours.

## Définition des cartes

```ts
type CardId = 'shield' | 'prism' | 'slowmo' | 'magnet' | 'secondChance' | 'ram';

interface CardDef {
  id: CardId;
  passive: boolean;                 // Seconde chance
  unlockPrice: number;              // 0 pour Bouclier et Ralenti
  upgradePrices: [number, number];  // niveau 2, niveau 3
  levels: [CardLevel, CardLevel, CardLevel];
}

interface CardLevel {
  duration?: number;     // secondes
  radius?: number;       // Aimant
  spawnWeight?: number;  // probabilité relative d'apparition
}
```

Toutes les valeurs (durées, prix) sont dans ce tableau de données, réglable sans toucher au code de la simulation.

## Dans la simulation

### État ajouté

```ts
interface CardState {
  hand: CardId[];                          // 2 maximum, la plus ancienne en premier
  active: Partial<Record<CardId, number>>; // temps restant par effet actif
  secondChanceUsed: boolean;
}
```

### Modificateurs

Les règles de `rules.ts` reçoivent un contexte au lieu de la seule matière :

```ts
interface RuleContext {
  material: Material;
  prism: boolean;   // compte comme les 3 matières
  shield: boolean;  // ignore la mort par obstacle ou zone
  ram: boolean;     // détruit les obstacles touchés
}
```

Ordre d'application lors d'un contact :
1. Bélier actif et obstacle (pas zone) : l'obstacle est détruit.
2. Prisme actif : l'obstacle ou la zone est résolu comme si la matière était la bonne.
3. Résolution normale.
4. Si le résultat est « mort » et que le Bouclier est actif : on passe. Sauf pour une chute dans un trou.
5. Si le résultat est toujours « mort » et que Seconde chance est en main et pas encore utilisée : on rembobine.

### Ralenti

La simulation reçoit `dt × 0,5` pour le monde. Les gestes sont traités sans changement, et la caméra et les animations d'interface utilisent le `dt` réel.

### Seconde chance

La simulation garde, tous les 5 m, un point de reprise sûr (position `s`, voie libre, matière). À la mort, on revient au dernier point situé à au moins 20 m avant l'obstacle fatal, et on active 1,5 s d'invincibilité.

### Apparition sur la piste

Le générateur d'obstacles réserve des « emplacements de carte » dans les segments de repos entre deux patterns, sur une voie libre. Le tirage utilise les `spawnWeight` des cartes du deck et un générateur dérivé de la graine.

## Progression sauvegardée

```ts
interface SaveData {
  version: number;
  coins: number;
  bestScore: number;
  unlocked: CardId[];
  cardLevels: Partial<Record<CardId, 1 | 2 | 3>>;
  deck: CardId[];
}
```

- `platform/storage.ts` expose `load(key)` et `save(key, value)`. Implémenté avec `localStorage` pour l'instant ; la spec `publication-mobile` le branche sur Capacitor Preferences.
- `state/migrations.ts` contient une fonction par version : `migrate(raw) → SaveData`. Une donnée illisible est copiée sous une clé `save-corrupt-<date>` puis remplacée par les valeurs par défaut.
- Les achats passent par des fonctions pures testées (`buyCard`, `upgradeCard`, `toggleDeck`) qui renvoient une nouvelle `SaveData` ou une erreur (« pas assez de pièces », « deck plein »).

## Interface

- HUD : 2 emplacements de carte en haut à droite, avec l'icône ; jauge de durée au-dessus de la balle pour chaque effet actif.
- Écran « Cartes » : grille de cartes, chaque carte affiche son niveau, son effet au niveau actuel et au niveau suivant, et les boutons Débloquer / Améliorer / Dans le deck.
- Écran de fin : pièces gagnées, total, raccourci vers l'écran Cartes si un achat est possible.

## Rendu

- Les cartes sur la piste : un `InstancedMesh` par type de carte (plan avec texture d'icône), qui flotte et tourne.
- Effets sur la balle : un halo (sphère légèrement plus grande, transparente, additive) dont la couleur dépend de l'effet. Prisme : couleur qui cycle entre les 3 matières.

## Stratégie de test

- `cards` : chaque carte a 3 niveaux, les prix augmentent.
- Simulation : ramassage, main pleine convertie en pièces, utilisation de la plus ancienne, durée remise à zéro, effets (bouclier sauve d'une vitre mais pas d'un trou, prisme passe tout, bélier détruit un pilier, aimant attire, ralenti divise la distance parcourue par 2).
- Seconde chance : la balle repart avant l'obstacle sur une voie sûre, une seule fois par partie.
- Progression : achats, améliorations, deck 1 à 4 cartes, migrations, sauvegarde illisible.
- Générateur : cartes uniquement depuis le deck, toujours sur une voie libre, fréquence moyenne proche de 1 pour 250 m sur 1 000 graines.
