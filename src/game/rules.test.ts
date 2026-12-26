import { describe, expect, it } from 'vitest';
import { GRAVITY, HIGH_BARRIER_HEIGHT, BARRIER_HEIGHT, JUMP_VELOCITY } from './config';
import { MATERIALS, PASSES, nextMaterial, resolveObstacle, resolveZone } from './rules';
import type { Material, ObstacleKind, ZoneKind } from './types';

const jumpHeight = (material: Material) => JUMP_VELOCITY[material] ** 2 / (2 * GRAVITY);

// Résultat attendu [au sol, en haut du saut de la matière], écrit d'après le tableau du GDD.
type Expected = 'pass' | 'break' | 'die';
const OBSTACLES: Record<ObstacleKind, Record<Material, [Expected, Expected]>> = {
  pillar: { stone: ['die', 'die'], wood: ['die', 'die'], metal: ['die', 'die'] },
  barrier: { stone: ['die', 'pass'], wood: ['die', 'pass'], metal: ['die', 'pass'] },
  highBarrier: { stone: ['die', 'die'], wood: ['die', 'pass'], metal: ['die', 'pass'] },
  glass: { stone: ['break', 'break'], wood: ['die', 'die'], metal: ['break', 'break'] },
  electric: { stone: ['pass', 'pass'], wood: ['pass', 'pass'], metal: ['die', 'die'] },
};

// Résultat attendu au sol. En l'air, toute zone est sans effet.
const ZONES: Record<ZoneKind, Record<Material, Expected>> = {
  water: { stone: 'die', wood: 'pass', metal: 'die' },
  lava: { stone: 'die', wood: 'die', metal: 'pass' },
  gap: { stone: 'die', wood: 'die', metal: 'die' },
};

describe('resolveObstacle', () => {
  for (const kind of Object.keys(OBSTACLES) as ObstacleKind[]) {
    for (const material of MATERIALS) {
      const [onGround, inAir] = OBSTACLES[kind][material];
      it(`${kind} / ${material} : sol ${onGround}, saut ${inAir}`, () => {
        expect(resolveObstacle(kind, material, 0).result).toBe(onGround);
        expect(resolveObstacle(kind, material, jumpHeight(material)).result).toBe(inAir);
      });
    }
  }

  it('donne le type d’obstacle comme raison de mort', () => {
    expect(resolveObstacle('glass', 'wood', 0)).toEqual({ result: 'die', reason: 'glass' });
  });

  it('laisse passer pile à la hauteur de la barrière', () => {
    expect(resolveObstacle('barrier', 'stone', BARRIER_HEIGHT).result).toBe('pass');
    expect(resolveObstacle('highBarrier', 'wood', HIGH_BARRIER_HEIGHT).result).toBe('pass');
  });
});

describe('resolveZone', () => {
  for (const kind of Object.keys(ZONES) as ZoneKind[]) {
    for (const material of MATERIALS) {
      const onGround = ZONES[kind][material];
      it(`${kind} / ${material} : sol ${onGround}, en l'air pass`, () => {
        expect(resolveZone(kind, material, true).result).toBe(onGround);
        expect(resolveZone(kind, material, false).result).toBe('pass');
      });
    }
  }

  it('annonce une chute pour un trou', () => {
    expect(resolveZone('gap', 'stone', true)).toEqual({ result: 'die', reason: 'fall' });
  });
});

describe('cohérence des réglages avec le tableau', () => {
  it('seules les matières de PASSES.highBarrier sautent assez haut', () => {
    const high = MATERIALS.filter((m) => jumpHeight(m) >= HIGH_BARRIER_HEIGHT);
    expect(high).toEqual(PASSES.highBarrier);
  });

  it('toutes les matières passent la barrière basse', () => {
    for (const m of MATERIALS) expect(jumpHeight(m)).toBeGreaterThan(BARRIER_HEIGHT);
  });

  it('le Bois saute plus haut que le Métal, le Métal plus haut que la Pierre', () => {
    expect(jumpHeight('wood')).toBeGreaterThan(jumpHeight('metal'));
    expect(jumpHeight('metal')).toBeGreaterThan(jumpHeight('stone'));
  });

  it('chaque paire du GDD a une seule matière solution', () => {
    const solutions = (a: ObstacleKind, b: ObstacleKind) =>
      MATERIALS.filter((m) => PASSES[a].includes(m) && PASSES[b].includes(m));
    expect(solutions('glass', 'electric')).toEqual(['stone']);
    expect(solutions('electric', 'highBarrier')).toEqual(['wood']);
    expect(solutions('glass', 'highBarrier')).toEqual(['metal']);
  });

  it('suit le cycle Pierre → Bois → Métal → Pierre', () => {
    expect(nextMaterial('stone')).toBe('wood');
    expect(nextMaterial('wood')).toBe('metal');
    expect(nextMaterial('metal')).toBe('stone');
  });
});
