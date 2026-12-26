/** Générateur pseudo-aléatoire seedé (mulberry32) : même graine, même suite. */

export interface Rng {
  /** Nombre dans [0, 1[. */
  next(): number;
  /** Nombre dans [min, max[. */
  range(min: number, max: number): number;
  /** Entier dans [min, max], bornes comprises. */
  int(min: number, max: number): number;
  /** Élément au hasard d'un tableau non vide. */
  pick<T>(items: readonly T[]): T;
  /** Élément tiré selon son poids. Un poids nul n'est jamais tiré. */
  weighted<T extends { weight: number }>(items: readonly T[]): T;
}

export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  function next(): number {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }

  function int(min: number, max: number): number {
    return min + Math.floor(next() * (max - min + 1));
  }

  return {
    next,
    int,
    range: (min, max) => min + next() * (max - min),
    pick(items) {
      if (items.length === 0) throw new Error('pick : tableau vide');
      return items[int(0, items.length - 1)];
    },
    weighted(items) {
      let total = 0;
      for (const item of items) total += item.weight;
      if (!(total > 0)) throw new Error('weighted : aucun poids positif');
      let target = next() * total;
      let last = items[0];
      for (const item of items) {
        if (item.weight <= 0) continue;
        last = item;
        target -= item.weight;
        if (target < 0) break;
      }
      // En cas d'erreur d'arrondi, `last` est le dernier élément de poids positif.
      return last;
    },
  };
}

/**
 * Graine dérivée pour un flux indépendant (terrain, obstacles…) :
 * changer la consommation d'un flux ne change pas les autres.
 */
export function deriveSeed(seed: number, stream: string): number {
  // FNV-1a sur le nom du flux, à partir de la graine.
  let hash = (0x811c9dc5 ^ seed) >>> 0;
  for (let i = 0; i < stream.length; i++) {
    hash = Math.imul(hash ^ stream.charCodeAt(i), 0x01000193) >>> 0;
  }
  return hash;
}
