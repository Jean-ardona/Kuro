export const LANES = [-1.4, 0, 1.4];
export const TRACK_WIDTH = 4.6;
export const BALL_R = 0.45;
export const GRAVITY = 40;
export const START_SPEED = 14;
export const MAX_SPEED = 32;
export const ACCELERATION = 0.35;
export const LANE_SNAP = 22;

export type Material = 'stone' | 'wood' | 'metal';
export const MATERIALS: Material[] = ['stone', 'wood', 'metal'];

interface MaterialInfo {
  label: string;
  color: string;
  roughness: number;
  metalness: number;
  /** Vitesse verticale du saut. La Pierre saute trop bas pour la haute barrière. */
  jump: number;
  /** Ambiance du monde quand la balle a cette matière (direction artistique B). */
  sky: string;
  terrain: string;
  light: string;
}

export const MATERIAL_INFO: Record<Material, MaterialInfo> = {
  stone: {
    label: 'Pierre',
    color: '#8d8a86',
    roughness: 0.95,
    metalness: 0,
    jump: 8.3,
    sky: '#e9d8bf',
    terrain: '#c9b48f',
    light: '#fff1dc',
  },
  wood: {
    label: 'Bois',
    color: '#b0743a',
    roughness: 0.8,
    metalness: 0,
    jump: 11.8,
    sky: '#cde6c0',
    terrain: '#8fbf6a',
    light: '#f4ffe8',
  },
  metal: {
    label: 'Métal',
    color: '#d5dde8',
    roughness: 0.2,
    metalness: 1,
    jump: 10,
    sky: '#c3cee0',
    terrain: '#8e99a8',
    light: '#e3ecff',
  },
};

/** Quelles matières passent chaque obstacle lié aux matières. */
export const PASSES = {
  glass: ['stone', 'metal'],
  electric: ['stone', 'wood'],
  water: ['wood'],
  lava: ['metal'],
} as const satisfies Record<string, readonly Material[]>;

export const DEATH = {
  water: "Coulé ! Seul le Bois flotte sur l'eau.",
  lava: 'Fondu ! Seul le Métal résiste à la lave.',
  glass: 'Le Bois ne casse pas le verre. Passe en Pierre ou en Métal.',
  electric: 'Électrocuté ! Le Métal conduit le courant. Passe en Pierre ou en Bois.',
  highBarrier: 'Trop haut ! Saute en Bois ou en Métal, la Pierre est trop lourde.',
  pillar: 'Boum ! Change de voie pour éviter les piliers.',
  barrier: 'Saute par-dessus les barrières (glisse vers le haut).',
  fall: 'Tombé ! Saute au-dessus des trous.',
} as const;
