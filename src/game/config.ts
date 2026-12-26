/** Constantes de réglage. Unités : mètres, secondes, pixels CSS pour les gestes. */

import type { Lane, Material, ObstacleKind } from './types';

// Simulation
export const FIXED_STEP = 1 / 120;
/** Un dt plus long (retour d'arrière-plan) est limité pour ne pas traverser les obstacles. */
export const MAX_FRAME_DT = 0.1;

// Piste et voies
export const LANE_X: Readonly<Record<Lane, number>> = { 0: -1.4, 1: 0, 2: 1.4 };
export const TRACK_WIDTH = 4.6;
export const START_LANE: Lane = 1;
/** Durée d'un changement de voie (exigence : moins de 0,15 s). */
export const LANE_CHANGE_DURATION = 0.12;

// Forme de la piste (s est la distance horizontale le long de la piste)
export const PATH = {
  sampleSpacing: 0.5,
  /** Échantillons gardés en mémoire (512 m). */
  capacity: 1024,
  /** La piste commence derrière le départ, pour la caméra. */
  startS: -30,
  ahead: 200,
  behind: 30,
  maxSlope: 0.3,
  minTurnRadius: 60,
  /** Cap maximal (rad) : la piste ne peut pas revenir sur elle-même. */
  maxHeading: 0.6,
  straightLength: [30, 80],
  turnLength: [40, 80],
  startStraightLength: 100,
} as const;

// Sections de terrain. Les paires [min, max] sont tirées au hasard.
export const TERRAIN = {
  startFlatLength: 70,
  weights: { flat: 3, rise: 2, descent: 3, bump: 2, crest: 2 },
  /** Au-delà de cette hauteur (ou en dessous de son opposé), la piste revient vers 0. */
  heightLimit: 10,
  flatLength: [20, 60],
  /** Un long plat (eau, lave) revient au moins tous les `longFlatEvery` mètres. */
  longFlatLength: [35, 60],
  longFlatEvery: 200,
  /** Longueur des raccords entre le plat et une pente. */
  easeLength: [8, 12],
  slope: [0.1, 0.25],
  slopeLength: [4, 20],
  bumpSlope: [0.12, 0.18],
  bumpEaseLength: [6, 8],
  /** Vitesse à partir de laquelle une bosse fait décoller (m/s). */
  bumpTakeoffSpeed: [25, 30],
  crestSlope: [0.2, 0.28],
  crestSlopeLength: [4, 10],
  /** Une crête fait toujours décoller au-dessus de la borne haute (m/s). */
  crestTakeoffSpeed: [17, 20],
} as const;

// Balle
export const BALL_RADIUS = 0.45;
export const START_MATERIAL: Material = 'metal';

// Vitesse : v0(t) = min(MAX_SPEED, START_SPEED + ACCELERATION * t)
export const START_SPEED = 14;
export const MAX_SPEED = 32;
export const ACCELERATION = 0.35;
/** Part de la gravité qui agit sur la vitesse dans une pente. */
export const SLOPE_FACTOR = 0.4;
/** Écart maximal avec la vitesse de base (0,15 = ±15 %). */
export const SPEED_TOLERANCE = 0.15;

// Saut et gravité
export const GRAVITY = 40;
/** Vitesse verticale au départ du saut. Hauteurs : 0,86 m, 1,74 m, 1,25 m. */
export const JUMP_VELOCITY: Readonly<Record<Material, number>> = {
  stone: 8.3,
  wood: 11.8,
  metal: 10,
};
/** Profondeur sous la piste au-delà de laquelle la balle est tombée dans un trou. */
export const FALL_DEPTH = 0.35;
/** Profondeur à laquelle la partie se termine, après la chute. */
export const FALL_DEATH_DEPTH = 4;
/** Vitesse (1/s) à laquelle l'effet d'une pente s'efface. */
export const SPEED_RECOVERY = 1;

// Obstacles
export const BARRIER_HEIGHT = 0.45;
export const HIGH_BARRIER_HEIGHT = 1;
/** Demi-longueur de la zone de contact le long de la piste, rayon de la balle compris. */
export const OBSTACLE_HALF_LENGTH: Readonly<Record<ObstacleKind, number>> = {
  pillar: 0.8,
  barrier: 0.35,
  highBarrier: 0.35,
  glass: 0.4,
  electric: 0.4,
};
/** Écart latéral maximal entre la balle et le centre d'une voie pour la toucher. */
export const LANE_HIT_WIDTH = 0.8;

// Pièces et score
export const COIN_HALF_LENGTH = 0.8;
export const COIN_PICKUP_HEIGHT = 1.4;
export const GLASS_BONUS = 25;

// Gestes
export const SWIPE_MIN_DISTANCE = 25;
/** Un tap dure moins que ceci et bouge de moins de TAP_MAX_DISTANCE. */
export const TAP_MAX_MS = 250;
export const TAP_MAX_DISTANCE = 15;

// Caméra : position = P(s - back) + U·up + R·(lateral·x), idem pour le point visé.
export const CAMERA = {
  back: 4.4,
  up: 2.5,
  lateral: 0.75,
  lookAhead: 9,
  lookUp: 0.8,
  lookLateral: 0.5,
  /** Vitesse du lissage exponentiel (1/s). */
  damping: 10,
  fovPortrait: 70,
  fovLandscape: 60,
  /** Degrés ajoutés entre START_SPEED et MAX_SPEED. */
  fovSpeedBoost: 12,
  /** Part de la hauteur de la balle suivie par la caméra pendant un saut. */
  airFollow: 0.5,
} as const;

// Génération des obstacles
export const GENERATOR = {
  /** Obstacles préparés au moins jusqu'à cette distance devant la balle. */
  /** Doit couvrir la piste affichée (RENDER.drawAhead). */
  ahead: 200,
  firstObstacleS: 60,
  /** Avant cette distance : obstacles seuls uniquement. */
  comboMinDistance: 300,
  /** Temps minimal entre deux obstacles (s). */
  reactionTime: 0.45,
  /** Temps minimal entre deux obstacles à sauter : le temps de retomber. */
  jumpRecoveryTime: 0.75,
  /** Durée d'un tap de changement de matière (s). */
  tapTime: 0.12,
  maxTaps: 2,
  /** Repos entre deux patterns (s de trajet), plus long après une combinaison. */
  restTime: [0.8, 1.5],
  comboRestFactor: 1.3,
  /** Courbure verticale sous laquelle on considère une crête ou une bosse. */
  crestCurvature: -0.04,
  crestClearTime: 0.8,
  /** Plus long avant un saut : la balle doit avoir atterri. */
  crestClearTimeJump: 1.3,
  /** Marge de temps minimale pour déclencher un saut réussi (s). */
  minJumpWindow: 0.12,
  jumpSampleTime: 0.02,
  gapJumpLead: 0.03,
  jumpLeadTolerance: 0.04,
  /** L'obstacle doit être visible depuis la caméra autant de temps à l'avance. */
  visibilityTime: 0.8,
  visibilityHeight: 0.3,
  waterLavaMaxSlope: 0.03,
  /** Marge ajoutée à la portée d'un saut pour l'eau et la lave (m). */
  zoneExtraLength: 3,
  maxFlatDetour: 40,
  gapLength: [2.2, 3],
  /** Décalages essayés quand le terrain refuse un pattern (m). */
  retryOffsets: [0, 6, 12, 18, 24],
  maxAttempts: 5,
  emptyLength: 12,
  coinChance: 0.5,
  coinSpacing: 1.6,
  maxCoinsPerLine: 8,
} as const;

// Affichage
export const RENDER = {
  maxDpr: 1.5,
  chunkLength: 32,
  chunkRowSpacing: 0.5,
  drawBehind: 24,
  drawAhead: 160,
  fogNear: 60,
  fogFar: 155,
  /** Décalage des positions monde tous les N mètres (précision des flottants 32 bits). */
  recenterEvery: 1000,
  groundDrop: 0.7,
  groundWidth: 22,
  popDuration: 0.1,
  /** Intervalle de mise à jour du score et des pièces à l'écran (s). */
  hudInterval: 0.1,
} as const;

export const COLORS = {
  sky: '#e9d8bf',
  road: '#f4ead6',
  roadLine: '#b59f7a',
  rim: '#8a7152',
  ground: '#c9b48f',
  water: '#2f8fd8',
  lava: '#ff5a1f',
  gap: '#2b1d14',
  pillar: '#4a4f5c',
  barrier: '#e04848',
  highBarrier: '#8a3fc4',
  highBarrierPost: '#3d2459',
  glass: '#8fe6ff',
  glassFrame: '#ffffff',
  electric: '#ffe81a',
  electricPost: '#2b2b33',
  coin: '#ffc93c',
  tree: '#5f8f4e',
  trunk: '#7a5636',
  rock: '#a79a86',
  // Décor Métal : ville dans le ciel.
  metalTower: '#a9c9e8',
  metalTowerFar: '#79a9d2',
  metalTowerTop: '#d5e9fa',
  metalTowerGlow: '#63e6ff',
  metalPlatform: '#e8f3ff',
  metalPlatformLeg: '#7397b8',
  metalCloud: '#f8fbff',
  metalCloudShade: '#b9d9f5',
  metalTile: '#ffffff',
  metalTileLine: '#b7d0e8',
} as const;

export const BALL_LOOK: Readonly<
  Record<Material, { color: string; roughness: number; metalness: number }>
> = {
  stone: { color: '#8d8a86', roughness: 0.95, metalness: 0 },
  wood: { color: '#b0743a', roughness: 0.75, metalness: 0 },
  metal: { color: '#d5dde8', roughness: 0.2, metalness: 1 },
};
// Portails : un tous les PORTAL_EVERY mètres. Aucun obstacle juste avant ni juste après.
export const PORTAL_EVERY = 300;
export const PORTAL_CLEAR_BEFORE = 15;
export const PORTAL_CLEAR_AFTER = 30;

export const WORLD_LOOK: Readonly<Record<Material, { sky: string; road: string }>> = {
  metal: { sky: '#62bfff', road: COLORS.metalTile },
  stone: { sky: '#e9d8bf', road: '#ffffff' },
  wood: { sky: '#a9d6b4', road: '#d9a066' },
};

/** Apparence de la piste et de ses abords selon la matière de la balle. */
export const TRACK_LOOK: Readonly<
  Record<Material, { rim: string; ground: string | null; glow: boolean }>
> = {
  // Métal : piste flottante, bords bleus lumineux, sans sol latéral.
  metal: { rim: '#20d5ff', ground: null, glow: true },
  // Pierre et bois gardent leurs abords jusqu'à leurs étapes de décor.
  stone: { rim: COLORS.rim, ground: COLORS.ground, glow: false },
  wood: { rim: COLORS.rim, ground: COLORS.ground, glow: false },
};
