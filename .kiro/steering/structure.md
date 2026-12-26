---
inclusion: always
---

# Structure du projet

```
src/
  main.tsx, App.tsx    Point d'entrée
  game/                Logique pure, testable (pas de React, pas de Three.js)
    config.ts          Constantes de réglage (vitesses, gravité, sauts, couleurs)
    rng.ts             Générateur aléatoire seedé
    path.ts            Forme de la piste : hauteur, virages, repère local
    rules.ts           Qui passe quel obstacle
    generator.ts       Création des patterns d'obstacles et validation d'équité
    simulation.ts      Avance le jeu d'un pas de temps : mouvement, collisions, score
    types.ts           Types partagés
  render/              Affichage 3D (React Three Fiber)
  ui/                  Interface en React DOM : HUD, menus, écrans
  state/               Stores zustand (partie en cours, progression sauvegardée, réglages)
  input/               Gestes tactiles et clavier → actions
  audio/               Sons et musique
  platform/            Sauvegarde, vibrations, cycle de vie de l'app (Capacitor)
prototype/             Ancien prototype, gardé comme référence, ne pas modifier
```

## Conventions

- Un test Vitest à côté du fichier testé : `path.ts` → `path.test.ts`.
- Composants React : un composant principal par fichier, nom de fichier en PascalCase.
- Les valeurs de réglage (vitesses, durées, distances) vont dans `src/game/config.ts`, pas en dur dans le code.
- Les textes affichés au joueur sont regroupés dans `src/ui/texts.ts`.
