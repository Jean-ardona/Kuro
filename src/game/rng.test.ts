import { describe, expect, it } from 'vitest';
import { createRng, deriveSeed } from './rng';

const take = (seed: number, n: number) => {
  const rng = createRng(seed);
  return Array.from({ length: n }, () => rng.next());
};

describe('createRng', () => {
  it('donne la même suite pour la même graine', () => {
    expect(take(42, 100)).toEqual(take(42, 100));
  });

  it('donne une suite différente pour une autre graine', () => {
    expect(take(1, 10)).not.toEqual(take(2, 10));
  });

  it('reste dans les bornes', () => {
    const rng = createRng(7);
    const ints = new Set<number>();
    for (let i = 0; i < 10_000; i++) {
      const n = rng.next();
      expect(n).toBeGreaterThanOrEqual(0);
      expect(n).toBeLessThan(1);
      const r = rng.range(-3, 5);
      expect(r).toBeGreaterThanOrEqual(-3);
      expect(r).toBeLessThan(5);
      ints.add(rng.int(1, 4));
    }
    expect([...ints].sort()).toEqual([1, 2, 3, 4]);
  });

  it('pick rend un élément du tableau et refuse un tableau vide', () => {
    const rng = createRng(3);
    const items = ['a', 'b', 'c'];
    for (let i = 0; i < 100; i++) expect(items).toContain(rng.pick(items));
    expect(() => rng.pick([])).toThrow();
  });

  it('weighted respecte les poids', () => {
    const rng = createRng(11);
    const items = [
      { id: 'a', weight: 1 },
      { id: 'jamais', weight: 0 },
      { id: 'b', weight: 3 },
    ];
    const count: Record<string, number> = { a: 0, jamais: 0, b: 0 };
    const draws = 20_000;
    for (let i = 0; i < draws; i++) count[rng.weighted(items).id]++;
    expect(count.jamais).toBe(0);
    expect(count.a / draws).toBeCloseTo(0.25, 1);
    expect(count.b / draws).toBeCloseTo(0.75, 1);
  });

  it('weighted refuse une liste sans poids positif', () => {
    const rng = createRng(1);
    expect(() => rng.weighted([])).toThrow();
    expect(() => rng.weighted([{ weight: 0 }])).toThrow();
  });
});

describe('deriveSeed', () => {
  it('est déterministe et sépare les flux', () => {
    expect(deriveSeed(5, 'terrain')).toBe(deriveSeed(5, 'terrain'));
    expect(deriveSeed(5, 'terrain')).not.toBe(deriveSeed(5, 'obstacles'));
    expect(deriveSeed(5, 'terrain')).not.toBe(deriveSeed(6, 'terrain'));
  });
});
