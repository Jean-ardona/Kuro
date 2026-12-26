import { PORTAL_EVERY } from './config';
import { worldAt } from './worlds';
import { describe, expect, it } from 'vitest';
import {
  FIXED_STEP,
  GLASS_BONUS,
  GRAVITY,
  JUMP_VELOCITY,
  LANE_X,
  MAX_SPEED,
  PATH,
  SPEED_TOLERANCE,
  START_SPEED,
} from './config';
import type { Path } from './path';
import { MATERIALS } from './rules';
import { baseSpeed, createGame, step } from './simulation';
import type { GameState } from './simulation';
import type { Action, Lane, Material, ObstacleKind, ZoneKind } from './types';

/** Piste d'essai : hauteur, pente et courbure données par des fonctions. */
function testPath(
  height: (s: number) => number = () => 0,
  slope: (s: number) => number = () => 0,
  curvature: (s: number) => number = () => 0,
): Path {
  return { update: () => {}, height, slope, curvature } as unknown as Path;
}

const constantSlope = (m: number) =>
  testPath(
    (s) => m * s,
    () => m,
  );

/** Montée de pente `a`, puis virage vertical qui fait décoller au-delà de `takeoff` m/s. */
function hill(takeoff: number, a = 0.18): Path {
  const k = GRAVITY / takeoff ** 2;
  const from = 10;
  const to = from + (2 * a) / k;
  const u = (s: number) => Math.min(Math.max(s - from, 0), to - from);
  return testPath(
    (s) => a * Math.min(s, from) + a * u(s) - (k * u(s) ** 2) / 2 - a * Math.max(s - to, 0),
    (s) => a - k * u(s),
    (s) => (s >= from && s < to ? -k : 0),
  );
}

const newGame = (path: Path = testPath(), material: Material = 'stone'): GameState => {
  const game = createGame(1, path);
  game.ball.material = material;
  return game;
};

/** Simule image par image jusqu'à ce que `until` soit vrai, 10 s au plus. */
function run(game: GameState, until: (g: GameState) => boolean, visit?: (g: GameState) => void) {
  for (let i = 0; i < 1200 && game.ball.alive && !until(game); i++) {
    step(game, FIXED_STEP, []);
    visit?.(game);
  }
}

const reach = (s: number) => (g: GameState) => g.ball.s >= s;

const act = (game: GameState, ...actions: Action[]) => step(game, 0, actions);

const addObstacle = (game: GameState, kind: ObstacleKind, s: number, lanes: Lane[] = [1]) =>
  game.obstacles.push({ id: game.obstacles.length, kind, s, lanes, broken: false });

const addZone = (game: GameState, kind: ZoneKind, s0: number, s1: number) =>
  game.zones.push({ id: game.zones.length, kind, s0, s1 });

const addCoin = (game: GameState, s: number, lane: Lane = 1) =>
  game.coins.push({ id: game.coins.length, s, lane, taken: false });

function jumpApex(game: GameState): number {
  let apex = 0;
  act(game, 'jump');
  run(
    game,
    (g) => g.ball.grounded,
    (g) => (apex = Math.max(apex, g.ball.y)),
  );
  return apex;
}

describe('vitesse', () => {
  it('part de 14 m/s et plafonne à 32 m/s', () => {
    expect(baseSpeed(0)).toBe(START_SPEED);
    expect(baseSpeed(10)).toBeCloseTo(17.5);
    expect(baseSpeed(1000)).toBe(MAX_SPEED);
  });

  it('accélère en descente et ralentit en montée, sans dépasser ±15 %', () => {
    for (const slope of [-0.3, -0.1, 0.1, 0.3]) {
      const game = newGame(constantSlope(slope));
      run(game, (g) => g.time >= 5);
      const ratio = game.ball.speed / baseSpeed(game.time);
      expect(Math.sign(ratio - 1)).toBe(-Math.sign(slope));
      expect(Math.abs(ratio - 1)).toBeLessThanOrEqual(SPEED_TOLERANCE + 1e-9);
    }
  });

  it('avance pareil à 30 et à 144 images par seconde', () => {
    const slow = newGame(constantSlope(-0.1));
    const fast = newGame(constantSlope(-0.1));
    for (let i = 0; i < 90; i++) step(slow, 1 / 30, []);
    for (let i = 0; i < 432; i++) step(fast, 1 / 144, []);
    expect(slow.ball.s).toBeCloseTo(fast.ball.s, 0);
  });

  it('limite un dt trop long', () => {
    const game = newGame();
    step(game, 5, []);
    expect(game.ball.s).toBeLessThan(2);
  });
});

describe('voies et matière', () => {
  it('change de voie en moins de 0,15 s, même de deux voies', () => {
    const game = newGame();
    act(game, 'left');
    run(game, (g) => g.time >= 0.149);
    expect(game.ball.x).toBeCloseTo(LANE_X[0]);
    act(game, 'right', 'right');
    run(game, (g) => g.time >= 0.298);
    expect(game.ball.x).toBeCloseTo(LANE_X[2]);
  });

  it('ignore un glissement au bord', () => {
    const game = newGame();
    act(game, 'left', 'left', 'left');
    expect(game.ball.lane).toBe(0);
  });

  it('change de matière au portail, jamais au tap', () => {
    const game = newGame();
    act(game, 'switch');
    expect(game.ball.material).toBe('stone');
    game.ball.s = PORTAL_EVERY - 0.01;
    step(game, 0.1, []);
    expect(game.portals).toBe(1);
    expect(game.ball.material).toBe(worldAt(game.seed, 1));
  });
});

describe('saut et crêtes', () => {
  it('monte à la hauteur prévue selon la matière, sur le plat comme en pente', () => {
    for (const material of MATERIALS) {
      const expected = JUMP_VELOCITY[material] ** 2 / (2 * GRAVITY);
      for (const slope of [0, 0.25, -0.25]) {
        expect(jumpApex(newGame(constantSlope(slope), material))).toBeCloseTo(expected, 2);
      }
    }
  });

  it('ne saute pas depuis les airs', () => {
    const game = newGame();
    act(game, 'jump');
    run(game, (g) => g.time >= 0.1);
    const { vy } = game.ball;
    act(game, 'jump');
    expect(game.ball.vy).toBe(vy);
  });

  it('décolle sur une crête prise vite, puis atterrit sur la pente', () => {
    const game = newGame(hill(18));
    game.time = 100;
    game.ball.speed = MAX_SPEED;
    let airborne = 0;
    let highest = 0;
    run(game, reach(80), (g) => {
      if (!g.ball.grounded) airborne++;
      highest = Math.max(highest, g.ball.y);
      expect(g.ball.y).toBeGreaterThanOrEqual(0);
    });
    expect(airborne * FIXED_STEP).toBeGreaterThan(0.2);
    expect(highest).toBeGreaterThan(0.5);
    expect(game.ball.grounded).toBe(true);
  });

  it('reste au sol sur une bosse prise lentement', () => {
    const game = newGame(hill(27));
    run(game, reach(60), (g) => expect(g.ball.grounded).toBe(true));
  });

  it('reste sur la vraie piste sans jamais passer dessous', () => {
    for (let seed = 0; seed < 20; seed++) {
      const game = createGame(seed);
      let jumps = 0;
      for (let i = 0; i < 90 * 60; i++) {
        step(game, 1 / 60, i % 90 === 0 ? ['jump'] : []);
        expect(game.ball.y).toBeGreaterThanOrEqual(0);
        if (!game.ball.grounded) jumps++;
      }
      expect(game.ball.alive).toBe(true);
      expect(jumps).toBeGreaterThan(0);
      expect(game.path.end).toBeGreaterThan(game.ball.s + PATH.ahead - 1);
    }
  });
});

describe('obstacles', () => {
  it('casse la vitre en Pierre, avec un bonus', () => {
    const game = newGame();
    addObstacle(game, 'glass', 10);
    run(game, reach(15));
    expect(game.ball.alive).toBe(true);
    expect(game.obstacles[0].broken).toBe(true);
    expect(game.bonus).toBe(GLASS_BONUS);
    expect(game.score).toBe(Math.floor(game.ball.s) + GLASS_BONUS);
  });

  it('tue avec la raison, puis fige la partie', () => {
    const game = newGame(testPath(), 'wood');
    addObstacle(game, 'glass', 10);
    run(game, reach(15));
    expect(game.ball.alive).toBe(false);
    expect(game.deathReason).toBe('glass');
    const { s } = game.ball;
    step(game, 0.1, ['switch']);
    expect(game.ball.s).toBe(s);
    expect(game.ball.material).toBe('wood');
  });

  it('épargne une balle sur une autre voie', () => {
    const game = newGame();
    addObstacle(game, 'pillar', 10, [0, 2]);
    run(game, reach(15));
    expect(game.ball.alive).toBe(true);
  });

  it('laisse sauter la barrière basse', () => {
    const game = newGame();
    addObstacle(game, 'barrier', 10);
    run(game, reach(8));
    act(game, 'jump');
    run(game, reach(15));
    expect(game.ball.alive).toBe(true);
  });

  it('arrête la Pierre à la haute barrière, pas le Métal', () => {
    for (const material of ['stone', 'metal'] as const) {
      const game = newGame(testPath(), material);
      addObstacle(game, 'highBarrier', 10);
      run(game, reach(6.6));
      act(game, 'jump');
      run(game, reach(15));
      expect(game.deathReason).toBe(material === 'stone' ? 'highBarrier' : null);
    }
  });

  it('ne traverse pas un obstacle quand les images sont lentes', () => {
    const game = newGame();
    game.time = 100;
    game.ball.speed = MAX_SPEED;
    addObstacle(game, 'pillar', 10);
    for (let i = 0; i < 10; i++) step(game, 0.1, []);
    expect(game.deathReason).toBe('pillar');
  });

  it('retire ce qui est loin derrière', () => {
    const game = newGame();
    addObstacle(game, 'glass', 5);
    addZone(game, 'gap', -20, -18);
    addCoin(game, 5);
    run(game, reach(40));
    expect(game.obstacles).toHaveLength(0);
    expect(game.zones).toHaveLength(0);
    expect(game.coins).toHaveLength(0);
  });
});

describe('zones et trous', () => {
  it('ne laisse passer que le Bois sur l’eau et le Métal sur la lave', () => {
    for (const material of MATERIALS) {
      for (const kind of ['water', 'lava'] as const) {
        const game = newGame(testPath(), material);
        addZone(game, kind, 10, 40);
        run(game, reach(45));
        const passes = material === (kind === 'water' ? 'wood' : 'metal');
        expect(game.deathReason).toBe(passes ? null : kind);
      }
    }
  });

  it('tombe dans un trou, puis meurt après la chute', () => {
    const game = newGame();
    addZone(game, 'gap', 10, 14);
    run(game, (g) => g.ball.falling);
    expect(game.ball.alive).toBe(true);
    act(game, 'jump', 'left');
    expect(game.ball.lane).toBe(1);
    run(game, () => false);
    expect(game.deathReason).toBe('fall');
    expect(game.ball.y).toBeLessThan(-4);
  });

  it('passe un trou en sautant', () => {
    const game = newGame();
    addZone(game, 'gap', 10, 14);
    run(game, reach(9));
    act(game, 'jump');
    run(game, reach(20));
    expect(game.ball.alive).toBe(true);
    expect(game.ball.grounded).toBe(true);
  });
});

describe('pièces', () => {
  it('ramasse les pièces de sa voie, une seule fois', () => {
    const game = newGame();
    addCoin(game, 5);
    addCoin(game, 8, 0);
    addCoin(game, 11);
    run(game, reach(20));
    expect(game.coinCount).toBe(2);
    expect(game.coins.map((c) => c.taken)).toEqual([true, false, true]);
  });

  it('compte le score en mètres', () => {
    const game = newGame();
    run(game, reach(25));
    expect(game.score).toBe(Math.floor(game.ball.s));
  });
});
