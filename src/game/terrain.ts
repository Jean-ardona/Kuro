/**
 * Relief de la piste, en sections enchaînées. Chaque section commence et finit à plat.
 * Elle est faite de segments dont la pente varie linéairement (arcs de parabole) :
 * la hauteur et la pente sont continues, et la pente ne dépasse jamais celle des raccords.
 */

import { GRAVITY, TERRAIN } from './config';
import { createRng, deriveSeed } from './rng';

export type SectionKind = 'flat' | 'rise' | 'descent' | 'bump' | 'crest';

export interface Segment {
  s0: number;
  length: number;
  /** Hauteur au début. */
  h0: number;
  /** Pente au début et à la fin. */
  m0: number;
  m1: number;
}

export interface Section {
  kind: SectionKind;
  s0: number;
  s1: number;
  segments: Segment[];
}

export const segmentHeight = (g: Segment, u: number) =>
  g.h0 + g.m0 * u + ((g.m1 - g.m0) * u * u) / (2 * g.length);

export const segmentSlope = (g: Segment, u: number) => g.m0 + ((g.m1 - g.m0) * u) / g.length;

/** Dérivée seconde de la hauteur, constante sur un segment. */
export const segmentCurvature = (g: Segment) => (g.m1 - g.m0) / g.length;

/** Segment décrit par sa pente de départ, sa pente d'arrivée et sa longueur. */
type Piece = readonly [m0: number, m1: number, length: number];

export interface Terrain {
  /** Section suivante, à la suite de la précédente. */
  next(): Section;
}

export function createTerrain(seed: number, startS: number): Terrain {
  const rng = createRng(deriveSeed(seed, 'terrain'));
  const range = ([min, max]: readonly [number, number]) => rng.range(min, max);

  let s = startS;
  let h = 0;
  let sinceLongFlat = 0;
  let first = true;

  /** Longueur du virage vertical qui fait décoller au-delà de `speed`. */
  const turnLength = (slope: number, speed: number) => (2 * slope * speed * speed) / GRAVITY;

  function pieces(kind: SectionKind, flatLength: readonly [number, number]): Piece[] {
    switch (kind) {
      case 'flat':
        return [[0, 0, range(flatLength)]];
      case 'rise':
      case 'descent': {
        const a = (kind === 'rise' ? 1 : -1) * range(TERRAIN.slope);
        const ease = range(TERRAIN.easeLength);
        return [
          [0, a, ease],
          [a, a, range(TERRAIN.slopeLength)],
          [a, 0, ease],
        ];
      }
      case 'bump': {
        const a = range(TERRAIN.bumpSlope);
        const ease = range(TERRAIN.bumpEaseLength);
        return [
          [0, a, ease],
          [a, -a, turnLength(a, range(TERRAIN.bumpTakeoffSpeed))],
          [-a, 0, ease],
        ];
      }
      case 'crest': {
        const a = range(TERRAIN.crestSlope);
        const ease = range(TERRAIN.easeLength);
        const straight = range(TERRAIN.crestSlopeLength);
        return [
          [0, a, ease],
          [a, a, straight],
          [a, -a, turnLength(a, range(TERRAIN.crestTakeoffSpeed))],
          [-a, -a, straight],
          [-a, 0, ease],
        ];
      }
    }
  }

  function chooseKind(): SectionKind {
    const kinds = Object.keys(TERRAIN.weights) as SectionKind[];
    return rng.weighted(
      kinds.map((kind) => {
        const tooHigh = kind === 'rise' && h > TERRAIN.heightLimit;
        const tooLow = kind === 'descent' && h < -TERRAIN.heightLimit;
        return { kind, weight: tooHigh || tooLow ? 0 : TERRAIN.weights[kind] };
      }),
    ).kind;
  }

  function next(): Section {
    let kind: SectionKind = 'flat';
    let flatLength: readonly [number, number] = TERRAIN.flatLength;
    if (first) {
      flatLength = [TERRAIN.startFlatLength, TERRAIN.startFlatLength];
      first = false;
    } else if (sinceLongFlat >= TERRAIN.longFlatEvery) {
      flatLength = TERRAIN.longFlatLength;
    } else {
      kind = chooseKind();
    }

    const s0 = s;
    const segments = pieces(kind, flatLength).map(([m0, m1, length]) => {
      const segment: Segment = { s0: s, length, h0: h, m0, m1 };
      s += length;
      h = segmentHeight(segment, length);
      return segment;
    });

    const isLongFlat = kind === 'flat' && s - s0 >= TERRAIN.longFlatLength[0];
    sinceLongFlat = isLongFlat ? 0 : sinceLongFlat + (s - s0);
    return { kind, s0, s1: s, segments };
  }

  return { next };
}
