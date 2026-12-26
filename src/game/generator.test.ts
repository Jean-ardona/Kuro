import { describe, expect, it } from 'vitest';
import { GENERATOR, GRAVITY, JUMP_VELOCITY, LANE_X } from './config';
import { createGenerator, PATTERNS } from './generator';
import type { Chunk, PlacedHazard } from './generator';
import { createPath } from './path';
import { MATERIALS, PASSES, nextMaterial } from './rules';
import { createGame, step } from './simulation';
import type { GameState } from './simulation';
import type { Action, Lane, Material } from './types';
import { hasSolution, needsJump, usualJumpLead, validate } from './validate';

function chunksUpTo(seed: number, distance: number, check?: (chunk: Chunk) => void): Chunk[] {
  const generator = createGenerator(seed, createPath(seed));
  const chunks: Chunk[] = [];
  let end = 0;
  while (end < distance) {
    const chunk = generator.next();
    check?.(chunk);
    chunks.push(chunk);
    end = chunk.hazards.at(-1)?.s1 ?? end + GENERATOR.emptyLength;
  }
  return chunks;
}

describe('createGenerator', () => {
  it('est déterminé par la graine, quel que soit le rythme des appels', () => {
    expect(chunksUpTo(8, 2000)).toEqual(chunksUpTo(8, 2000));
    expect(chunksUpTo(8, 500)).not.toEqual(chunksUpTo(9, 500));

    const fill = (stride: number) => {
      const path = createPath(8);
      const generator = createGenerator(8, path);
      const world: GameState = createGame(8, path);
      for (let s = 0; s <= 1500; s += stride) {
        path.update(s);
        generator.update(s, world);
      }
      return [world.obstacles, world.zones, world.coins];
    };
    expect(fill(1)).toEqual(fill(150));
  });

  it('ne pose que des patterns justes (1 000 graines, 3 km)', { timeout: 120_000 }, () => {
    const errors: string[] = [];
    const counts = new Map<string, number>();
    let total = 0;
    let empty = 0;

    for (let seed = 0; seed < 1000; seed++) {
      const path = createPath(seed);
      const generator = createGenerator(seed, path);
      let previous: PlacedHazard | undefined;
      let end = 0;
      while (end < 3000) {
        const { pattern, hazards, coins } = generator.next();
        if (!pattern) {
          empty++;
          end += GENERATOR.emptyLength;
          continue;
        }
        total++;
        counts.set(pattern, (counts.get(pattern) ?? 0) + 1);
        const violations = validate(hazards, path, previous);
        if (violations.length > 0) errors.push(`graine ${seed} ${pattern}: ${violations}`);

        const def = PATTERNS.find((d) => d.id === pattern)!;
        if (hazards[0].s0 < def.minDistance) errors.push(`graine ${seed} ${pattern}: trop tôt`);
        for (const coin of coins) {
          if (coin.s >= hazards[0].s0) errors.push(`graine ${seed}: pièce sur un obstacle`);
        }
        previous = hazards.at(-1)!;
        end = previous.s1;
      }
    }

    expect(errors.slice(0, 10)).toEqual([]);
    const share = (id: string) => (counts.get(id) ?? 0) / total;
    console.log(
      `patterns : ${total}, tronçons vides : ${empty}\n` +
        PATTERNS.map((d) => `  ${d.id} ${(100 * share(d.id)).toFixed(1)} %`).join('\n'),
    );
    expect(share('water') + share('lava')).toBeLessThanOrEqual(0.15);
    // Aucun pattern ne doit disparaître à cause des contraintes de terrain.
    for (const { id } of PATTERNS) expect(share(id), id).toBeGreaterThan(0.02);
  });

  it('rend l’eau et la lave plus longues qu’un saut', () => {
    const airtime = (2 * JUMP_VELOCITY.wood) / GRAVITY;
    for (let seed = 0; seed < 100; seed++) {
      for (const { hazards } of chunksUpTo(seed, 3000)) {
        for (const h of hazards) {
          if (h.kind === 'water' || h.kind === 'lava') {
            expect(h.s1 - h.s0).toBeGreaterThan(14 * airtime);
          }
        }
      }
    }
  });
});

describe('validate', () => {
  it('refuse une suite sans solution', () => {
    const wall = (kind: 'water' | 'lava', s: number) => ({ kind, s0: s, s1: s + 10 });
    // Bois puis Métal demandent un tap, impossible sans distance.
    expect(hasSolution([wall('water', 100), wall('lava', 110)])).toBe(false);
    expect(hasSolution([wall('water', 100), wall('lava', 130)])).toBe(true);
  });

  it('refuse deux obstacles trop proches', () => {
    const glass = (s: number) => ({ kind: 'glass' as const, s0: s, s1: s });
    expect(validate([glass(40), glass(43)], createPath(1))).toContain('reaction');
  });
});

/**
 * Joueur automatique : matière, voie et saut choisis d'après le prochain obstacle.
 * S'il survit, chaque obstacle généré a bien une solution jouable.
 */
function autopilot(game: GameState): Action[] {
  const { ball } = game;
  const ahead = [
    ...game.obstacles.map((o) => ({ kind: o.kind, s0: o.s, s1: o.s, lanes: o.lanes })),
    ...game.zones.map((z) => ({ ...z, lanes: [0, 1, 2] as Lane[] })),
  ]
    .filter((h) => h.s1 + 1 > ball.s)
    .sort((a, b) => a.s0 - b.s0);
  const next = ahead[0];
  if (!next) return [];
  const actions: Action[] = [];

  if (next.kind === 'pillar') {
    const free = ([0, 1, 2] as Lane[])
      .filter((lane) => !next.lanes.includes(lane))
      .sort((a, b) => Math.abs(LANE_X[a] - ball.x) - Math.abs(LANE_X[b] - ball.x))[0];
    if (free !== ball.lane) actions.push(free < ball.lane ? 'left' : 'right');
  } else if (!PASSES[next.kind].includes(ball.material)) {
    let material: Material = ball.material;
    while (!PASSES[next.kind].includes(material)) {
      material = nextMaterial(material);
      actions.push('switch');
    }
    expect(MATERIALS).toContain(material);
  }

  if (ball.grounded && needsJump(next.kind)) {
    const material = actions.reduce<Material>(
      (m, a) => (a === 'switch' ? nextMaterial(m) : m),
      ball.material,
    );
    if (next.s0 - ball.s <= ball.speed * usualJumpLead(next.kind, material)) actions.push('jump');
  }
  return actions;
}

describe('partie complète', () => {
  it('un joueur parfait ne meurt jamais (200 graines, 90 s)', { timeout: 120_000 }, () => {
    const deaths: string[] = [];
    for (let seed = 0; seed < 200; seed++) {
      const path = createPath(seed);
      const generator = createGenerator(seed, path);
      const game = createGame(seed, path);
      for (let frame = 0; frame < 90 * 60 && game.ball.alive; frame++) {
        generator.update(game.ball.s, game);
        step(game, 1 / 60, autopilot(game));
      }
      if (!game.ball.alive) {
        deaths.push(`graine ${seed} : ${game.deathReason} à ${Math.round(game.ball.s)} m`);
      }
    }
    expect(deaths.slice(0, 10)).toEqual([]);
  });
});
