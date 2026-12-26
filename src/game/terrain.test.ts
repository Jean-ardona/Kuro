import { describe, expect, it } from 'vitest';
import { GRAVITY, PATH, TERRAIN } from './config';
import { createTerrain, segmentCurvature, segmentHeight, segmentSlope } from './terrain';
import type { Section, SectionKind } from './terrain';

function sectionsUpTo(seed: number, distance: number): Section[] {
  const terrain = createTerrain(seed, PATH.startS);
  const sections = [terrain.next()];
  while (sections[sections.length - 1].s1 < distance) sections.push(terrain.next());
  return sections;
}

const sharpest = (section: Section) => Math.min(...section.segments.map(segmentCurvature));

describe('createTerrain', () => {
  it('est déterministe par graine', () => {
    expect(sectionsUpTo(123, 3000)).toEqual(sectionsUpTo(123, 3000));
    expect(sectionsUpTo(123, 500)).not.toEqual(sectionsUpTo(124, 500));
  });

  it('commence par un long plat', () => {
    const [first] = sectionsUpTo(1, 100);
    expect(first.kind).toBe('flat');
    expect(first.s0).toBe(PATH.startS);
    expect(first.s1).toBe(PATH.startS + TERRAIN.startFlatLength);
  });

  it('respecte les contraintes sur 1 000 graines de 3 km', () => {
    const errors: string[] = [];
    const seen = new Set<SectionKind>();

    for (let seed = 0; seed < 1000; seed++) {
      let s = PATH.startS;
      let h = 0;
      let m = 0;
      let lastLongFlatEnd = PATH.startS + TERRAIN.startFlatLength;

      for (const section of sectionsUpTo(seed, 3000)) {
        const fail = (what: string) => errors.push(`graine ${seed}, s=${section.s0}: ${what}`);
        seen.add(section.kind);

        for (const g of section.segments) {
          if (Math.abs(g.s0 - s) > 1e-9) fail('trou entre deux segments');
          if (Math.abs(g.h0 - h) > 1e-9) fail('marche');
          if (Math.abs(g.m0 - m) > 1e-9) fail('cassure de pente');
          if (Math.max(Math.abs(g.m0), Math.abs(g.m1)) > PATH.maxSlope) fail('pente trop forte');
          s = g.s0 + g.length;
          h = segmentHeight(g, g.length);
          m = segmentSlope(g, g.length);
          if (Math.abs(h) > 20) fail('hauteur hors limites');
        }
        if (Math.abs(m) > 1e-9) fail('la section ne finit pas à plat');

        const length = section.s1 - section.s0;
        if (section.kind === 'flat') {
          if (section.segments.some((g) => g.m0 !== 0 || g.m1 !== 0)) fail('plat en pente');
          if (length >= TERRAIN.longFlatLength[0]) {
            if (section.s0 - lastLongFlatEnd > TERRAIN.longFlatEvery + 80) fail('plats trop rares');
            lastLongFlatEnd = section.s1;
          }
        }
        // Une crête fait décoller à 20 m/s ; une bosse seulement à partir de 25 m/s.
        if (section.kind === 'crest') {
          if (-sharpest(section) * TERRAIN.crestTakeoffSpeed[1] ** 2 < GRAVITY - 1e-9) {
            fail('crête trop douce');
          }
        }
        if (section.kind === 'bump') {
          if (-sharpest(section) * TERRAIN.bumpTakeoffSpeed[0] ** 2 > GRAVITY + 1e-9) {
            fail('bosse trop vive');
          }
        }
      }
    }

    expect(errors.slice(0, 10)).toEqual([]);
    expect([...seen].sort()).toEqual(['bump', 'crest', 'descent', 'flat', 'rise']);
  });
});
