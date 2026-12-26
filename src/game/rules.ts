/** Qui passe quel obstacle. Seule source de ce tableau dans le code (voir GDD.md). */

import { BARRIER_HEIGHT, HIGH_BARRIER_HEIGHT } from './config';
import type { Material, ObstacleKind, Outcome, ZoneKind } from './types';

/** Ordre du cycle de changement de matière. */
export const MATERIALS: readonly Material[] = ['stone', 'wood', 'metal'];

export function nextMaterial(material: Material): Material {
  return MATERIALS[(MATERIALS.indexOf(material) + 1) % MATERIALS.length];
}

/**
 * Matières capables de passer chaque obstacle en restant sur sa voie.
 * Barrières et trou : en sautant. Pilier : personne, il faut changer de voie.
 */
export const PASSES: Readonly<Record<ObstacleKind | ZoneKind, readonly Material[]>> = {
  pillar: [],
  barrier: MATERIALS,
  highBarrier: ['wood', 'metal'],
  glass: ['stone', 'metal'],
  electric: ['stone', 'wood'],
  water: ['wood'],
  lava: ['metal'],
  gap: MATERIALS,
};

const PASS: Outcome = { result: 'pass' };

/**
 * Résultat du contact avec un obstacle, sur sa voie.
 * `y` est la hauteur du bas de la balle. Seules les barrières se franchissent par le haut :
 * pilier, vitre et électricité arrêtent la balle quelle que soit sa hauteur.
 */
export function resolveObstacle(kind: ObstacleKind, material: Material, y: number): Outcome {
  switch (kind) {
    case 'pillar':
      return { result: 'die', reason: kind };
    case 'barrier':
      return y >= BARRIER_HEIGHT ? PASS : { result: 'die', reason: kind };
    case 'highBarrier':
      // La hauteur seule décide : le saut de la Pierre est trop bas pour y arriver.
      return y >= HIGH_BARRIER_HEIGHT ? PASS : { result: 'die', reason: kind };
    case 'glass':
      return PASSES.glass.includes(material) ? { result: 'break' } : { result: 'die', reason: kind };
    case 'electric':
      return PASSES.electric.includes(material) ? PASS : { result: 'die', reason: kind };
  }
}

/** Résultat d'une zone sous la balle. En l'air, elle n'a aucun effet. */
export function resolveZone(kind: ZoneKind, material: Material, grounded: boolean): Outcome {
  if (!grounded) return PASS;
  if (kind === 'gap') return { result: 'die', reason: 'fall' };
  return PASSES[kind].includes(material) ? PASS : { result: 'die', reason: kind };
}
