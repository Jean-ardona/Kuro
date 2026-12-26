import { describe, expect, it } from 'vitest';
import { PATH } from './config';
import { createPath, createTrackSample } from './path';
import type { Path, TrackSample, Vec3 } from './path';

const dot = (a: Vec3, b: Vec3) => a.x * b.x + a.y * b.y + a.z * b.z;
const heading = (p: TrackSample) => Math.atan2(p.tangent.x, -p.tangent.z);

/** Parcourt la piste comme le fait le jeu, en la prolongeant au fur et à mesure. */
function walk(path: Path, to: number, step: number, visit: (s: number) => void) {
  for (let s = 0; s <= to; s += step) {
    path.update(s);
    visit(s);
  }
}

describe('createPath', () => {
  it('est continue, avec pente ≤ 30 % et rayon de virage ≥ 60 m (100 graines, 2 km)', () => {
    const step = PATH.sampleSpacing;
    const current = createTrackSample();
    const previous = createTrackSample();
    const worst = { slope: 0, gap: 0, turn: 0, heading: 0, kink: 0 };

    for (let seed = 0; seed < 100; seed++) {
      const path = createPath(seed);
      path.sample(0, previous);
      walk(path, 2000, step, (s) => {
        if (s === 0) return;
        path.sample(s, current);
        const gap = Math.hypot(
          current.pos.x - previous.pos.x,
          current.pos.y - previous.pos.y,
          current.pos.z - previous.pos.z,
        );
        worst.slope = Math.max(worst.slope, Math.abs(current.slope));
        worst.gap = Math.max(worst.gap, gap);
        worst.turn = Math.max(worst.turn, Math.abs(heading(current) - heading(previous)) / step);
        worst.heading = Math.max(worst.heading, Math.abs(heading(current)));
        worst.kink = Math.max(worst.kink, Math.abs(current.slope - previous.slope));
        path.sample(s, previous);
      });
    }

    expect(worst.slope).toBeLessThanOrEqual(PATH.maxSlope);
    expect(worst.gap).toBeLessThanOrEqual(step * Math.hypot(1, PATH.maxSlope) + 1e-9);
    expect(worst.turn).toBeLessThanOrEqual(1 / PATH.minTurnRadius + 1e-6);
    expect(worst.heading).toBeLessThanOrEqual(PATH.maxHeading + 1e-6);
    // La pente change au plus de la courbure verticale maximale (crête à 17 m/s) sur un pas.
    expect(worst.kink).toBeLessThan(0.1);
  });

  it('a un repère orthonormé, avec right horizontal et up vers le haut', () => {
    const path = createPath(9);
    const p = createTrackSample();
    walk(path, 3000, 0.37, (s) => {
      path.sample(s, p);
      for (const v of [p.tangent, p.right, p.up]) expect(dot(v, v)).toBeCloseTo(1, 6);
      expect(dot(p.tangent, p.right)).toBeCloseTo(0, 4);
      expect(dot(p.tangent, p.up)).toBeCloseTo(0, 4);
      expect(dot(p.right, p.up)).toBeCloseTo(0, 4);
      expect(p.right.y).toBe(0);
      expect(p.up.y).toBeGreaterThan(0.9);
    });
  });

  it('a la même forme pour la même graine, quel que soit le rythme des appels', () => {
    const smooth = createPath(77);
    const jerky = createPath(77);
    for (let s = 0; s <= 1000; s += 1) smooth.update(s);
    jerky.findFlat(900, 30);
    jerky.update(1000);
    const a = createTrackSample();
    const b = createTrackSample();
    for (let s = 900; s <= 1100; s += 0.7) {
      expect(smooth.sample(s, a)).toEqual(jerky.sample(s, b));
    }
    expect(createPath(1).height(150)).not.toBe(createPath(2).height(150));
  });

  it('garde au moins 30 m derrière et 150 m devant, même après 12 km', () => {
    const path = createPath(4);
    walk(path, 12_000, 5, (s) => {
      expect(path.start).toBeLessThanOrEqual(s - PATH.behind);
      expect(path.end).toBeGreaterThanOrEqual(s + 150);
    });
  });

  it('donne une hauteur cohérente avec la pente', () => {
    const path = createPath(12);
    walk(path, 1500, 0.5, (s) => {
      const measured = (path.height(s + 0.5) - path.height(s)) / 0.5;
      const mean = (path.slope(s) + path.slope(s + 0.5)) / 2;
      expect(Math.abs(measured - mean)).toBeLessThan(0.03);
    });
  });

  it('place un point à côté et au-dessus de la piste', () => {
    const path = createPath(5);
    const p = path.sample(100, createTrackSample());
    const q = path.toWorld(100, 1.4, 2, { x: 0, y: 0, z: 0 });
    const d = { x: q.x - p.pos.x, y: q.y - p.pos.y, z: q.z - p.pos.z };
    expect(dot(d, p.right)).toBeCloseTo(1.4, 3);
    expect(dot(d, p.up)).toBeCloseTo(2, 3);
    expect(dot(d, p.tangent)).toBeCloseTo(0, 3);
  });

  it('findFlat rend un plat assez long, de pente nulle', () => {
    for (let seed = 0; seed < 50; seed++) {
      const path = createPath(seed);
      let from = 100;
      for (let i = 0; i < 5; i++) {
        const flat = path.findFlat(from, 30);
        expect(flat.s0).toBeGreaterThanOrEqual(from);
        expect(flat.s1 - flat.s0).toBeGreaterThanOrEqual(30);
        expect(flat.s0 - from).toBeLessThan(350);
        path.update(flat.s1);
        for (let s = flat.s0 + 0.5; s < flat.s1 - 0.5; s += 0.5) {
          expect(path.slope(s)).toBe(0);
        }
        from = flat.s1;
      }
    }
    expect(() => createPath(0).findFlat(0, 100)).toThrow();
  });
});
