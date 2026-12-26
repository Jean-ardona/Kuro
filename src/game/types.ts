/** Types partagés par la logique, le rendu et l'interface. */

export type Material = 'stone' | 'wood' | 'metal';

export type Lane = 0 | 1 | 2;

export type Action = 'left' | 'right' | 'jump' | 'switch' | 'card';

export type ObstacleKind = 'pillar' | 'barrier' | 'highBarrier' | 'glass' | 'electric';

export type ZoneKind = 'water' | 'lava' | 'gap';

/** Obstacle ponctuel, à la distance `s`, sur une ou plusieurs voies. */
export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  s: number;
  lanes: Lane[];
  broken: boolean;
}

/** Zone sur toute la largeur de la piste, de `s0` à `s1`. */
export interface Zone {
  id: number;
  kind: ZoneKind;
  /** Voies couvertes ; toutes si absent. */
  lanes?: Lane[];
  s0: number;
  s1: number;
}

export interface BallState {
  /** Distance le long de la piste (m). */
  s: number;
  /** Décalage latéral actuel (m). */
  x: number;
  /** Voie visée. */
  lane: Lane;
  /** Hauteur du bas de la balle au-dessus de la piste (m). */
  y: number;
  /** Vitesse verticale dans le repère monde (m/s). */
  vy: number;
  /** Vitesse le long de la piste (m/s). */
  speed: number;
  grounded: boolean;
  material: Material;
  alive: boolean;
  /** Tombée dans un trou : plus aucune action, la mort suit. */
  falling: boolean;
}

export interface Coin {
  id: number;
  s: number;
  lane: Lane;
  taken: boolean;
}

export type DeathReason = Exclude<ObstacleKind | ZoneKind, 'gap'> | 'fall';

export type Outcome =
  | { result: 'pass' }
  | { result: 'break' }
  | { result: 'die'; reason: DeathReason };
