/** Avance la partie : mouvement, collisions, score. L'état est modifié sur place. */

import {
  ACCELERATION,
  COIN_HALF_LENGTH,
  COIN_PICKUP_HEIGHT,
  FALL_DEATH_DEPTH,
  FALL_DEPTH,
  FIXED_STEP,
  GLASS_BONUS,
  GRAVITY,
  JUMP_VELOCITY,
  LANE_CHANGE_DURATION,
  LANE_HIT_WIDTH,
  LANE_X,
  MAX_FRAME_DT,
  MAX_SPEED,
  OBSTACLE_HALF_LENGTH,
  PATH,
  PORTAL_EVERY,
  SLOPE_FACTOR,
  SPEED_RECOVERY,
  SPEED_TOLERANCE,
  START_LANE,
  START_MATERIAL,
  START_SPEED,
} from './config';
import { createPath } from './path';
import type { Path } from './path';
import { worldAt } from './worlds';
import { resolveObstacle, resolveZone } from './rules';
import type { Action, BallState, Coin, DeathReason, Lane, Obstacle, Zone } from './types';

export interface GameState {
  path: Path;
  seed: number;
  /** Nombre de portails traversés. */
  portals: number;
  ball: BallState;
  /** Durée de la partie (s). */
  time: number;
  /** Temps pas encore simulé (pas fixe). */
  accumulator: number;
  /** Vitesse latérale du changement de voie en cours (m/s). */
  laneSpeed: number;
  /** Triés par `s` croissant. Ce qui est loin derrière est retiré. */
  obstacles: Obstacle[];
  zones: Zone[];
  coins: Coin[];
  coinCount: number;
  bonus: number;
  score: number;
  deathReason: DeathReason | null;
}

export function createGame(seed: number, path: Path = createPath(seed)): GameState {
  return {
    path,
    seed,
    portals: 0,
    ball: {
      s: 0,
      x: LANE_X[START_LANE],
      lane: START_LANE,
      y: 0,
      vy: 0,
      speed: START_SPEED,
      grounded: true,
      material: START_MATERIAL,
      alive: true,
      falling: false,
    },
    time: 0,
    accumulator: 0,
    laneSpeed: 0,
    obstacles: [],
    zones: [],
    coins: [],
    coinCount: 0,
    bonus: 0,
    score: 0,
    deathReason: null,
  };
}

/** Vitesse de base après `time` secondes, hors effet des pentes. */
export const baseSpeed = (time: number) => Math.min(MAX_SPEED, START_SPEED + ACCELERATION * time);

/**
 * Applique les actions tout de suite, puis simule `dt` secondes par pas fixes,
 * pour un comportement identique quel que soit le nombre d'images par seconde.
 */
export function step(state: GameState, dt: number, actions: readonly Action[]): void {
  if (!state.ball.alive) return;
  for (const action of actions) applyAction(state, action);

  state.accumulator += Math.min(dt, MAX_FRAME_DT);
  while (state.accumulator >= FIXED_STEP - 1e-9 && state.ball.alive) {
    state.accumulator -= FIXED_STEP;
    fixedStep(state, FIXED_STEP);
  }

  state.path.update(state.ball.s);
  prune(state);
}

function applyAction(state: GameState, action: Action): void {
  const { ball, path } = state;
  if (ball.falling) return;

  switch (action) {
    case 'left':
    case 'right': {
      const lane = ball.lane + (action === 'left' ? -1 : 1);
      if (lane < 0 || lane > 2) return;
      ball.lane = lane as Lane;
      state.laneSpeed = Math.abs(LANE_X[ball.lane] - ball.x) / LANE_CHANGE_DURATION;
      return;
    }
    case 'jump':
      if (!ball.grounded) return;
      ball.grounded = false;
      // La vitesse verticale est celle du monde : elle inclut celle de la pente.
      ball.vy = ball.speed * path.slope(ball.s) + JUMP_VELOCITY[ball.material];
      return;
    case 'switch':
      // Le tap ne fait plus rien : seuls les portails changent la matière.
      return;
    case 'card':
      // Spec `cartes-et-progression`.
      return;
  }
}

function fixedStep(state: GameState, dt: number): void {
  const previousS = state.ball.s;
  updateSpeed(state, dt);
  move(state, dt);
  if (state.ball.s >= (state.portals + 1) * PORTAL_EVERY) {
    state.portals++;
    state.ball.material = worldAt(state.seed, state.portals);
  }
  updateZones(state);
  if (!state.ball.falling) {
    updateObstacles(state, previousS);
    if (state.ball.alive) updateCoins(state, previousS);
  }
  state.score = Math.floor(state.ball.s) + state.bonus;
}

function updateSpeed(state: GameState, dt: number): void {
  const { ball, path } = state;
  let offset = ball.speed - baseSpeed(state.time);
  state.time += dt;

  if (ball.grounded) {
    const slope = path.slope(ball.s);
    offset -= GRAVITY * (slope / Math.hypot(1, slope)) * SLOPE_FACTOR * dt;
  }
  offset -= offset * SPEED_RECOVERY * dt;

  const base = baseSpeed(state.time);
  const limit = base * SPEED_TOLERANCE;
  ball.speed = base + Math.min(Math.max(offset, -limit), limit);
}

function zoneAt(state: GameState, s: number): Zone | undefined {
  for (const zone of state.zones) {
    if (s >= zone.s0 && s <= zone.s1) return zone;
  }
  return undefined;
}

function move(state: GameState, dt: number): void {
  const { ball, path } = state;

  const target = LANE_X[ball.lane];
  const maxMove = state.laneSpeed * dt;
  ball.x += Math.min(Math.max(target - ball.x, -maxMove), maxMove);

  const previousS = ball.s;
  const previousSlope = path.slope(previousS);

  // Crête : la piste s'éloigne plus vite que la gravité ne ramène la balle.
  if (ball.grounded && ball.speed ** 2 * path.curvature(previousS) < -GRAVITY) {
    ball.grounded = false;
    ball.vy = ball.speed * previousSlope;
  }

  const previousHeight = ball.grounded ? 0 : path.height(previousS) + ball.y;
  ball.s += ball.speed * dt;
  const overGap = zoneAt(state, ball.s)?.kind === 'gap';

  if (ball.grounded) {
    if (overGap) {
      ball.grounded = false;
      ball.vy = ball.speed * previousSlope;
    }
    return;
  }

  const worldY = previousHeight + ball.vy * dt - (GRAVITY * dt * dt) / 2;
  ball.vy -= GRAVITY * dt;
  ball.y = worldY - path.height(ball.s);

  if (overGap && ball.y < -FALL_DEPTH) ball.falling = true;
  // Au-dessus d'un trou, rien ne porte la balle. À peine sous la piste, elle peut encore
  // se rattraper de l'autre côté.
  if (!overGap && !ball.falling && ball.y <= 0) {
    ball.y = 0;
    ball.vy = 0;
    ball.grounded = true;
  }
}

function die(state: GameState, reason: DeathReason): void {
  state.ball.alive = false;
  state.deathReason = reason;
}

function updateZones(state: GameState): void {
  const { ball } = state;
  if (ball.falling) {
    if (ball.y < -FALL_DEATH_DEPTH) die(state, 'fall');
    return;
  }
  const zone = zoneAt(state, ball.s);
  // Le trou est géré par le mouvement : la balle quitte le sol puis tombe.
  if (!zone || zone.kind === 'gap') return;
  if (zone.lanes && !zone.lanes.some((l) => Math.abs(LANE_X[l] - ball.x) < LANE_HIT_WIDTH)) return;
  const outcome = resolveZone(zone.kind, ball.material, ball.grounded);
  if (outcome.result === 'die') die(state, outcome.reason);
}

function updateObstacles(state: GameState, previousS: number): void {
  const { ball } = state;
  for (const obstacle of state.obstacles) {
    if (!ball.alive) return;
    const half = OBSTACLE_HALF_LENGTH[obstacle.kind];
    // Tout le trajet du pas est testé : on ne traverse pas un obstacle.
    if (obstacle.broken || ball.s < obstacle.s - half || previousS > obstacle.s + half) continue;
    if (!obstacle.lanes.some((lane) => Math.abs(LANE_X[lane] - ball.x) < LANE_HIT_WIDTH)) continue;

    const outcome = resolveObstacle(obstacle.kind, ball.material, ball.y);
    if (outcome.result === 'die') die(state, outcome.reason);
    else if (outcome.result === 'break') {
      obstacle.broken = true;
      state.bonus += GLASS_BONUS;
    }
  }
}

function updateCoins(state: GameState, previousS: number): void {
  const { ball } = state;
  if (ball.y >= COIN_PICKUP_HEIGHT) return;
  for (const coin of state.coins) {
    if (coin.taken || ball.s < coin.s - COIN_HALF_LENGTH || previousS > coin.s + COIN_HALF_LENGTH) {
      continue;
    }
    if (Math.abs(LANE_X[coin.lane] - ball.x) >= LANE_HIT_WIDTH) continue;
    coin.taken = true;
    state.coinCount++;
  }
}

/** Retire ce qui est loin derrière la balle. */
function prune(state: GameState): void {
  const limit = state.ball.s - PATH.behind;
  while (state.obstacles.length > 0 && state.obstacles[0].s < limit) state.obstacles.shift();
  while (state.zones.length > 0 && state.zones[0].s1 < limit) state.zones.shift();
  while (state.coins.length > 0 && state.coins[0].s < limit) state.coins.shift();
}
