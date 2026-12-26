/** Équité des obstacles : solution, temps de réaction, visibilité et terrain. */

import {
  ACCELERATION,
  BARRIER_HEIGHT,
  CAMERA,
  GENERATOR,
  GRAVITY,
  HIGH_BARRIER_HEIGHT,
  JUMP_VELOCITY,
  MAX_SPEED,
  OBSTACLE_HALF_LENGTH,
  SPEED_TOLERANCE,
  START_SPEED,
} from './config';
import type { Path } from './path';
import { MATERIALS, PASSES } from './rules';
import type { Material, ObstacleKind, ZoneKind } from './types';

/** Obstacle ou zone, vu le long de la piste. Un obstacle ponctuel a `s0 === s1`. */
export interface Hazard {
  kind: ObstacleKind | ZoneKind;
  s0: number;
  s1: number;
}

export type Violation = 'solution' | 'reaction' | 'crest' | 'visibility' | 'terrain' | 'jump';

// Vitesse de base à la distance `s` quand la balle a roulé à `ratio` fois cette vitesse.
const baseSpeedAt = (s: number, ratio: number) =>
  Math.min(MAX_SPEED, Math.sqrt(START_SPEED ** 2 + (2 * ACCELERATION * Math.max(s, 0)) / ratio));

/** Vitesse la plus haute possible en `s` (balle lente jusque-là, puis en descente). */
export const maxSpeedAt = (s: number) =>
  baseSpeedAt(s, 1 - SPEED_TOLERANCE) * (1 + SPEED_TOLERANCE);

/** Vitesse la plus basse possible en `s`. */
export const minSpeedAt = (s: number) =>
  baseSpeedAt(s, 1 + SPEED_TOLERANCE) * (1 - SPEED_TOLERANCE);

export const needsJump = (kind: Hazard['kind']) =>
  kind === 'barrier' || kind === 'highBarrier' || kind === 'gap';

/** Nombre de taps pour passer d'une matière à l'autre dans le cycle. */
const taps = (from: Material, to: Material) =>
  (MATERIALS.indexOf(to) - MATERIALS.indexOf(from) + MATERIALS.length) % MATERIALS.length;

/** Existe-t-il une suite de matières qui passe tout, dans le temps disponible ? */
export function hasSolution(hazards: readonly Hazard[]): boolean {
  let reachable: readonly Material[] = MATERIALS;
  for (let i = 0; i < hazards.length; i++) {
    const { kind, s0 } = hazards[i];
    // Un pilier s'évite en changeant de voie, quelle que soit la matière.
    const allowed = kind === 'pillar' ? MATERIALS : PASSES[kind];
    const time = i === 0 ? Infinity : (s0 - hazards[i - 1].s1) / maxSpeedAt(s0);
    reachable = allowed.filter((to) =>
      reachable.some((from) => {
        const count = taps(from, to);
        return count <= GENERATOR.maxTaps && count * GENERATOR.tapTime <= time;
      }),
    );
    if (reachable.length === 0) return false;
  }
  return true;
}

/** Y a-t-il une crête ou une bosse entre `from` et `to` ? */
export function hasCrest(path: Path, from: number, to: number): boolean {
  for (let s = from; s <= to; s += 0.5) {
    if (path.curvature(s) < GENERATOR.crestCurvature) return true;
  }
  return false;
}

/** Ligne de vue entre la caméra, `visibilityTime` avant l'obstacle, et celui-ci. */
function isVisible(path: Path, hazard: Hazard): boolean {
  const from = hazard.s0 - maxSpeedAt(hazard.s0) * GENERATOR.visibilityTime - CAMERA.back;
  const eye = path.height(from) + CAMERA.up;
  const height = hazard.s0 === hazard.s1 ? GENERATOR.visibilityHeight : 0.05;
  const rise = (path.height(hazard.s0) + height - eye) / (hazard.s0 - from);
  for (let s = from + 1; s < hazard.s0; s += 1) {
    if (path.height(s) > eye + rise * (s - from)) return false;
  }
  return true;
}

function checkTerrain(path: Path, { kind, s0, s1 }: Hazard): boolean {
  if (kind === 'water' || kind === 'lava') {
    for (let s = s0; s <= s1; s += 0.5) {
      if (Math.abs(path.slope(s)) >= GENERATOR.waterLavaMaxSlope) return false;
    }
  } else if (kind === 'gap') {
    for (let s = s0 - 2; s <= s1; s += 0.5) {
      if (path.slope(s) > 0.01) return false;
    }
  }
  return true;
}

/**
 * Le saut parti de `takeoff` à la vitesse `speed` franchit-il l'obstacle ?
 * La trajectoire n'est contrôlée qu'en quelques points : ce calcul tourne pendant la partie.
 */
function clears(path: Path, hazard: Hazard, material: Material, speed: number, takeoff: number) {
  const { kind, s0, s1 } = hazard;
  const startHeight = path.height(takeoff);
  const vy = speed * path.slope(takeoff) + JUMP_VELOCITY[material];
  /** Hauteur de la balle au-dessus de la piste à la distance `s`. */
  const above = (s: number) => {
    const t = (s - takeoff) / speed;
    return startHeight + vy * t - (GRAVITY * t * t) / 2 - path.height(s);
  };

  let from: number;
  let to: number;
  let height = 0;
  if (kind === 'gap') {
    // Il faut retomber après le trou.
    from = s0;
    to = s1;
  } else {
    const half = OBSTACLE_HALF_LENGTH[kind as ObstacleKind];
    height = kind === 'highBarrier' ? HIGH_BARRIER_HEIGHT : BARRIER_HEIGHT;
    from = s0 - half;
    to = s1 + half;
  }
  if (takeoff >= from) return false;

  // Aux deux bords et au milieu de l'obstacle, puis : pas retombé avant d'y arriver.
  return (
    above(from) > height &&
    above(to) > height &&
    above((from + to) / 2) > height &&
    above(takeoff + (from - takeoff) / 2) > 0
  );
}

/** Durée pendant laquelle déclencher le saut permet de passer (s), jusqu'à `enough`. */
export function jumpWindow(
  path: Path,
  hazard: Hazard,
  material: Material,
  speed: number,
  enough = Infinity,
): number {
  const dt = GENERATOR.jumpSampleTime;
  let window = 0;
  for (let lead = dt; lead <= 0.6 && window < enough - 1e-9; lead += dt) {
    if (clears(path, hazard, material, speed, hazard.s0 - speed * lead)) window += dt;
  }
  return window;
}

/**
 * Avance habituelle du joueur : sommet du saut au-dessus d'une barrière, ou départ juste
 * avant le bord d'un trou (s).
 */
export const usualJumpLead = (kind: Hazard['kind'], material: Material) =>
  kind === 'gap' ? GENERATOR.gapJumpLead : JUMP_VELOCITY[material] / GRAVITY;

/** Sauter au moment habituel, un peu plus tôt ou un peu plus tard, doit suffire. */
function clearsUsualJump(path: Path, hazard: Hazard, material: Material, speed: number) {
  const lead = usualJumpLead(hazard.kind, material);
  const tolerance = GENERATOR.jumpLeadTolerance;
  // Au bord d'un trou, on ne peut pas sauter plus tard que le bord.
  const late = hazard.kind === 'gap' ? lead : lead - tolerance;
  return [late, lead, lead + tolerance].every((t) =>
    clears(path, hazard, material, speed, hazard.s0 - speed * t),
  );
}

/**
 * Le relief change la hauteur des sauts. Chaque matière prévue doit passer en sautant au
 * moment habituel, avec une marge suffisante, et la Pierre ne doit pas passer une haute
 * barrière.
 */
function isJumpFair(path: Path, hazard: Hazard): boolean {
  const { minJumpWindow: enough, jumpSampleTime } = GENERATOR;
  return [minSpeedAt(hazard.s0), maxSpeedAt(hazard.s0)].every(
    (speed) =>
      PASSES[hazard.kind].every(
        (m) =>
          clearsUsualJump(path, hazard, m, speed) &&
          jumpWindow(path, hazard, m, speed, enough) >= enough - 1e-9,
      ) &&
      (hazard.kind !== 'highBarrier' ||
        jumpWindow(path, hazard, 'stone', speed, jumpSampleTime) === 0),
  );
}

/**
 * Vérifie de nouveaux obstacles, triés par distance, qui suivent `previous`.
 * Rend la liste des règles enfreintes, vide si tout est juste.
 */
export function validate(
  hazards: readonly Hazard[],
  path: Path,
  previous?: Hazard,
): Violation[] {
  const violations = new Set<Violation>();
  if (!hasSolution(previous ? [previous, ...hazards] : hazards)) violations.add('solution');

  hazards.forEach((hazard, i) => {
    const { kind, s0 } = hazard;
    const speed = maxSpeedAt(s0);
    const jump = needsJump(kind);
    path.ensure(hazard.s1 + 2);

    const before = i > 0 ? hazards[i - 1] : previous;
    if (before) {
      const minTime =
        jump && needsJump(before.kind) ? GENERATOR.jumpRecoveryTime : GENERATOR.reactionTime;
      if ((s0 - before.s1) / speed < minTime - 1e-9) violations.add('reaction');
    }
    const clearTime = jump ? GENERATOR.crestClearTimeJump : GENERATOR.crestClearTime;
    if (hasCrest(path, s0 - speed * clearTime, s0)) violations.add('crest');
    if (!isVisible(path, hazard)) violations.add('visibility');
    if (!checkTerrain(path, hazard)) violations.add('terrain');
    if (jump && violations.size === 0 && !isJumpFair(path, hazard)) violations.add('jump');
  });

  return [...violations];
}
