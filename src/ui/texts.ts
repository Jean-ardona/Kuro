/** Textes affichés au joueur. */

import { PASSES } from '../game/rules';
import type { DeathReason, Material } from '../game/types';

export const TEXTS = {
  title: 'Kinetic Drift',
  play: 'Jouer',
  replay: 'Rejouer',
  resume: 'Reprendre',
  paused: 'Pause',
  best: 'Record',
  newRecord: 'Nouveau record !',
  meters: 'm',
  coins: 'Pièces',
  next: 'Suivant',
  controls: 'Glisse pour changer de voie ou sauter, traverse les portails pour changer de monde.',
  fears: 'craint',
  noWebGL:
    'Ce jeu a besoin de la 3D (WebGL 2), que ton navigateur ne propose pas. ' +
    'Mets-le à jour ou essaie un autre navigateur.',
} as const;

export const MATERIAL_NAMES: Readonly<Record<Material, string>> = {
  stone: 'Pierre',
  wood: 'Bois',
  metal: 'Métal',
};

/** Obstacles liés à la matière, dans la forme « craint … ». */
const HAZARD_NAMES = {
  glass: 'la vitre',
  electric: "l'électricité",
  highBarrier: 'la haute barrière',
  water: "l'eau",
  lava: 'la lave',
} as const;

/** Ce qu'une matière ne passe pas, d'après le tableau des règles. */
export const weaknesses = (material: Material) =>
  (Object.keys(HAZARD_NAMES) as (keyof typeof HAZARD_NAMES)[])
    .filter((kind) => !PASSES[kind].includes(material))
    .map((kind) => HAZARD_NAMES[kind])
    .join(', ');

export const DEATH_MESSAGES: Readonly<Record<DeathReason, string>> = {
  glass: 'Le Bois ne casse pas le verre. Prends la voie libre.',
  electric: 'Électrocuté ! Le Métal conduit le courant. Prends la voie libre.',
  highBarrier: 'Trop haut pour la Pierre. Prends la voie libre.',
  water: 'Coulé ! Contourne l\'eau.',
  lava: 'Fondu ! Contourne la lave.',
  pillar: 'Boum ! Change de voie pour éviter les piliers.',
  barrier: 'Saute par-dessus les barrières (glisse vers le haut).',
  fall: 'Tombé ! Saute au-dessus des trous.',
};
