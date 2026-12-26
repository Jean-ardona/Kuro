# Design : ambiance visuelle et sonore

## Vue d'ensemble

- **Thèmes** : un thème par monde (`render/themes.ts`) décrit la palette et le jeu de décor.
- **Teinte de matière** : une couche par-dessus le thème, mélangée à chaque frame.
- **Effets** : un seul système de particules et quelques effets de caméra, déclenchés par les événements de la simulation.
- **Audio** : un petit moteur basé sur la Web Audio API (`audio/`), sans dépendance externe.

## Événements de la simulation

La simulation remplit à chaque pas une liste d'événements réutilisée (pas d'allocation) :

```ts
type GameEvent =
  | { type: 'materialChanged'; material: Material }
  | { type: 'jump' } | { type: 'land'; impact: number }
  | { type: 'glassBroken'; s: number } | { type: 'coin'; streak: number }
  | { type: 'cardPicked' } | { type: 'cardUsed'; card: CardId }
  | { type: 'death'; reason: DeathReason } | { type: 'finished' };
```

Le rendu, l'audio et les vibrations lisent cette liste. La simulation ne sait rien d'eux.

## Thèmes et teintes

```ts
interface Theme {
  sky: Color; fog: Color; terrain: Color; track: Color; light: Color;
  decor: DecorModelId[];       // modèles du monde
  decorDensity: number;
}
```

La couleur finale = `mélange(thème, teinte de la matière, 0,35)`. La transition se fait par interpolation vers la couleur cible, avec un amortissement réglé pour atteindre 95 % en 0,3 s.

## Décor

- Modèles low-poly en glTF (`.glb`), une seule géométrie et un seul matériau par modèle, avec les couleurs en vertex colors pour éviter les textures.
- Un `InstancedMesh` par modèle. Les emplacements sont générés avec la piste (graine dérivée), posés selon le repère `R/U` de la piste, à au moins 1 m du bord.
- Source des modèles : packs CC0 (par exemple Kenney), ou modèles faits dans Blender. Chaque source est notée dans `CREDITS.md`.

## Tilt-shift

Un post-traitement maison en 2 passes (flou vertical et horizontal à résolution réduite, mélangé selon la position verticale). On évite la dépendance `postprocessing` pour garder le contrôle du coût. Désactivé en qualité basse.

## Particules

Un `InstancedMesh` de 200 petits quads orientés vers la caméra, avec un tampon circulaire de particules (position, vitesse, durée de vie, couleur) mis à jour sans allocation. Émetteurs : roulement (selon la matière), atterrissage, vitre, pièce, mort.

## Audio

- `audio/engine.ts` : un `AudioContext` créé au premier geste, un bus effets et un bus musique, chacun avec son gain.
- Sons courts décodés une fois en `AudioBuffer`. Un son joué = un `AudioBufferSourceNode` (léger, recommandé par la Web Audio API).
- Roulement : 3 boucles qui tournent en permanence, seul le gain de la matière actuelle est ouvert ; `playbackRate` suit la vitesse.
- Musique : 3 pistes de même durée démarrées au même instant sur le même `AudioContext`, ce qui garantit la synchronisation. Le changement de matière modifie seulement les gains.
- Formats : `.ogg` avec repli `.m4a` pour iOS.

## Vibrations

`platform/haptics.ts` : utilise `navigator.vibrate` dans le navigateur, et le plugin Capacitor Haptics dans l'application (spec `publication-mobile`). Désactivable dans les réglages.

## Qualité automatique

Un moniteur calcule la moyenne des fps sur 3 s glissantes pendant la partie. Sous 50 fps, il passe en qualité basse et ne revient pas en haute pendant la session.

## Stratégie de test

- Tests Vitest : mélange des couleurs, file d'événements sans allocation, tampon circulaire des particules, moniteur de qualité (bascule après 3 s sous 50 fps), progression de hauteur des pièces.
- Vérification manuelle sur téléphone : budget de draw calls avec `?debug`, synchronisation de la musique, rendu des effets.
