/** Textes affichés au joueur. */

import { PASSES } from '../game/rules';
import type { DeathReason, Material, ObstacleKind, ZoneKind } from '../game/types';

export const TEXTS = {
  loading: 'Chargement',
} as const;

export const MATERIAL_NAMES: Readonly<Record<Material, string>> = {
  stone: 'Pierre',
  wood: 'Bois',
  metal: 'Métal',
};

/** « Pierre ou en Métal », d'après le tableau des règles. */
const switchTo = (kind: ObstacleKind | ZoneKind) =>
  PASSES[kind].map((m) => MATERIAL_NAMES[m]).join(' ou en ');

export const DEATH_MESSAGES: Readonly<Record<DeathReason, string>> = {
  glass: `Le Bois ne casse pas le verre. Passe en ${switchTo('glass')}.`,
  electric: `Électrocuté ! Le Métal conduit le courant. Passe en ${switchTo('electric')}.`,
  highBarrier: `Trop haut ! Saute en ${switchTo('highBarrier')}, la Pierre est trop lourde.`,
  water: `Coulé ! Passe en ${switchTo('water')} pour flotter.`,
  lava: `Fondu ! Seul le ${switchTo('lava')} résiste à la lave.`,
  pillar: 'Boum ! Change de voie pour éviter les piliers.',
  barrier: 'Saute par-dessus les barrières (glisse vers le haut).',
  fall: 'Tombé ! Saute au-dessus des trous.',
};
