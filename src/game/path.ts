/**
 * Forme de la piste : relief (terrain.ts) et virages doux, échantillonnés tous les 0,5 m
 * dans un tampon circulaire. `s` est la distance horizontale le long de la piste.
 * La forme ne dépend que de la graine, pas de l'ordre ni du rythme des appels.
 */

import { PATH, TERRAIN } from './config';
import { createRng, deriveSeed } from './rng';
import { createTerrain, segmentCurvature, segmentHeight, segmentSlope } from './terrain';
import type { Section } from './terrain';

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

/** Repère local de la piste en un point. */
export interface TrackSample {
  pos: Vec3;
  /** Vers l'avant, incliné selon la pente. */
  tangent: Vec3;
  /** Vers la droite, horizontal. */
  right: Vec3;
  /** Perpendiculaire à la piste, right × tangent. */
  up: Vec3;
  slope: number;
  /** Dérivée seconde de la hauteur (négative sur une crête). */
  curvature: number;
}

export interface FlatRange {
  s0: number;
  s1: number;
}

export interface Path {
  /** Bornes de la piste lisible. Les lectures hors bornes sont ramenées dedans. */
  readonly start: number;
  readonly end: number;
  /** Prolonge la piste devant la balle. L'arrière est recyclé par le tampon circulaire. */
  update(ballS: number): void;
  /** Prolonge la piste au moins jusqu'à `s` (génération des obstacles). */
  ensure(s: number): void;
  /** Écrit le repère en `s` dans `out`, sans allocation. */
  sample(s: number, out: TrackSample): TrackSample;
  height(s: number): number;
  slope(s: number): number;
  curvature(s: number): number;
  /** Position 3D d'un point décalé de `x` à droite et `y` au-dessus de la piste. */
  toWorld(s: number, x: number, y: number, out: Vec3): Vec3;
  /** Premier plat d'au moins `minLength` mètres à partir de `fromS` (eau, lave). */
  findFlat(fromS: number, minLength: number): FlatRange;
}

export function createTrackSample(): TrackSample {
  const vec = () => ({ x: 0, y: 0, z: 0 });
  return { pos: vec(), tangent: vec(), right: vec(), up: vec(), slope: 0, curvature: 0 };
}

// Disposition d'un échantillon. `tangent` et `up` se déduisent de `right` et de la pente.
const POS = 0;
const RIGHT_X = 3;
const RIGHT_Z = 4;
const SLOPE = 5;
const CURVATURE = 6;
const STRIDE = 7;

/** Virage (ou ligne droite si `turn` vaut 0) : courbure en cloche, donc sans à-coup. */
interface Bend {
  s0: number;
  length: number;
  heading: number;
  turn: number;
}

function createBends(seed: number) {
  const rng = createRng(deriveSeed(seed, 'bends'));
  let bend: Bend = { s0: PATH.startS, length: PATH.startStraightLength, heading: 0, turn: 0 };
  let straight = true;

  function advance(): void {
    const s0 = bend.s0 + bend.length;
    const heading = bend.heading + bend.turn;
    if (straight) {
      const turn = rng.range(-PATH.maxHeading, PATH.maxHeading) - heading;
      // La courbure au milieu du virage vaut 2·turn/length.
      const minLength = 2 * Math.abs(turn) * PATH.minTurnRadius;
      const length = Math.max(rng.range(...PATH.turnLength), minLength);
      bend = { s0, length, heading, turn };
    } else {
      bend = { s0, length: rng.range(...PATH.straightLength), heading, turn: 0 };
    }
    straight = !straight;
  }

  return {
    headingAt(s: number): number {
      while (s > bend.s0 + bend.length) advance();
      const u = (s - bend.s0) / bend.length;
      return bend.heading + bend.turn * (u - Math.sin(2 * Math.PI * u) / (2 * Math.PI));
    },
  };
}

export function createPath(seed: number): Path {
  const { sampleSpacing: step, capacity, startS } = PATH;
  const data = new Float64Array(capacity * STRIDE);
  const terrain = createTerrain(seed, startS);
  const bends = createBends(seed);
  const sections: Section[] = [terrain.next()];

  let count = 0;
  let posX = 0;
  let posZ = 0;

  const firstIndex = () => Math.max(0, count - capacity);
  const offsetOf = (index: number) => (index % capacity) * STRIDE;
  const lastSection = () => sections[sections.length - 1];

  function sectionAt(s: number): Section {
    while (s > lastSection().s1) sections.push(terrain.next());
    let i = sections.length - 1;
    while (i > 0 && s < sections[i].s0) i--;
    return sections[i];
  }

  function addSample(): void {
    const s = startS + count * step;
    if (count > 0) {
      // Intégration du cap au point milieu. -z est l'avant au départ, +x la droite.
      const mid = bends.headingAt(s - step / 2);
      posX += Math.sin(mid) * step;
      posZ -= Math.cos(mid) * step;
    }

    const segments = sectionAt(s).segments;
    let j = segments.length - 1;
    while (j > 0 && s < segments[j].s0) j--;
    const segment = segments[j];
    const u = s - segment.s0;
    const slope = segmentSlope(segment, u);

    const heading = bends.headingAt(s);
    const o = offsetOf(count);
    data[o + POS] = posX;
    data[o + POS + 1] = segmentHeight(segment, u);
    data[o + POS + 2] = posZ;
    data[o + RIGHT_X] = Math.cos(heading);
    data[o + RIGHT_Z] = Math.sin(heading);
    data[o + SLOPE] = slope;
    data[o + CURVATURE] = segmentCurvature(segment);
    count++;
  }

  const endS = () => startS + (count - 1) * step;

  function ensure(s: number): void {
    while (endS() < s) addSample();
    const startOfTrack = startS + firstIndex() * step;
    while (sections.length > 1 && sections[0].s1 < startOfTrack) sections.shift();
  }

  const update = (ballS: number) => ensure(ballS + PATH.ahead);

  // Position de la lecture courante : deux échantillons et leur mélange.
  let a = 0;
  let b = 0;
  let t = 0;

  function locate(s: number): void {
    const index = Math.min(Math.max((s - startS) / step, firstIndex()), count - 1);
    const i = Math.floor(index);
    a = offsetOf(i);
    b = offsetOf(Math.min(i + 1, count - 1));
    t = index - i;
  }

  const lerp = (field: number) => data[a + field] + (data[b + field] - data[a + field]) * t;

  // Repère à la position courante, réutilisé à chaque lecture.
  const frame = createTrackSample();

  function readFrame(out: TrackSample): TrackSample {
    out.pos.x = lerp(POS);
    out.pos.y = lerp(POS + 1);
    out.pos.z = lerp(POS + 2);
    const x = lerp(RIGHT_X);
    const z = lerp(RIGHT_Z);
    const length = Math.hypot(x, z);
    const cos = x / length;
    const sin = z / length;
    const slope = lerp(SLOPE);
    const norm = Math.hypot(1, slope);
    out.right.x = cos;
    out.right.y = 0;
    out.right.z = sin;
    // L'avant horizontal est (sin, 0, -cos) ; up = right × tangent.
    out.tangent.x = sin / norm;
    out.tangent.y = slope / norm;
    out.tangent.z = -cos / norm;
    out.up.x = (-sin * slope) / norm;
    out.up.y = 1 / norm;
    out.up.z = (cos * slope) / norm;
    out.slope = slope;
    out.curvature = lerp(CURVATURE);
    return out;
  }

  update(0);

  return {
    get start() {
      return startS + firstIndex() * step;
    },
    get end() {
      return endS();
    },
    update,
    ensure,
    sample(s, out) {
      locate(s);
      return readFrame(out);
    },
    height(s) {
      locate(s);
      return lerp(POS + 1);
    },
    slope(s) {
      locate(s);
      return lerp(SLOPE);
    },
    curvature(s) {
      locate(s);
      return lerp(CURVATURE);
    },
    toWorld(s, x, y, out) {
      locate(s);
      const { pos, right, up } = readFrame(frame);
      out.x = pos.x + right.x * x + up.x * y;
      out.y = pos.y + right.y * x + up.y * y;
      out.z = pos.z + right.z * x + up.z * y;
      return out;
    },
    findFlat(fromS, minLength) {
      if (minLength > TERRAIN.longFlatLength[0]) {
        throw new Error(`findFlat : au plus ${TERRAIN.longFlatLength[0]} m garantis`);
      }
      // Le relief a son propre générateur : l'avancer ici ne change pas la forme de la piste.
      for (let i = 0; ; i++) {
        if (i === sections.length) sections.push(terrain.next());
        const { kind, s0, s1 } = sections[i];
        const from = Math.max(s0, fromS);
        if (kind === 'flat' && s1 - from >= minLength) return { s0: from, s1 };
      }
    },
  };
}
