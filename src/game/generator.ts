/**
 * Place les obstacles et les pièces, pattern par pattern. Le résultat ne dépend que de la
 * graine : chaque pattern est vérifié par `validate` avant d'être posé.
 */

import {
  GENERATOR,
  GRAVITY,
  JUMP_VELOCITY,
  PORTAL_CLEAR_AFTER,
  PORTAL_CLEAR_BEFORE,
  PORTAL_EVERY,
} from './config';
import type { Path } from './path';
import { createRng, deriveSeed } from './rng';
import type { Rng } from './rng';
import type { Coin, Lane, Obstacle, ObstacleKind, Zone, ZoneKind } from './types';
import { hasCrest, maxSpeedAt, validate } from './validate';
import type { Hazard } from './validate';

/** Élément d'un pattern, placé à `at` mètres de son début. */
type Piece =
  | { at: number; kind: ObstacleKind; lanes: Lane[] }
  | { at: number; kind: ZoneKind; length: number; lanes?: Lane[] };

interface PatternContext {
  rng: Rng;
  /** Vitesse maximale prévue là où le pattern sera posé. */
  speed: number;
}

export interface PatternDef {
  id: string;
  weight: number;
  /** Distance parcourue avant que le pattern puisse apparaître. */
  minDistance: number;
  needsFlat?: boolean;
  build(ctx: PatternContext): Piece[];
}

export type PlacedHazard = Hazard & { lanes: Lane[] };

export interface Chunk {
  /** `null` pour un tronçon vide. */
  pattern: string | null;
  hazards: PlacedHazard[];
  coins: { s: number; lane: Lane }[];
}

export interface World {
  obstacles: Obstacle[];
  zones: Zone[];
  coins: Coin[];
}

export interface Generator {
  /** Tronçon suivant : repos (avec des pièces), puis un pattern. */
  next(): Chunk;
  /** Remplit `world` jusqu'à assez loin devant la balle. */
  update(ballS: number, world: World): void;
}

const ALL_LANES: Lane[] = [0, 1, 2];
const combo = GENERATOR.comboMinDistance;

const obstacle = (kind: ObstacleKind, at = 0, lanes: Lane[] = ALL_LANES): Piece => ({
  kind,
  at,
  lanes: [...lanes],
});

/** Deux voies sur trois : il en reste toujours une pour passer. */
const twoLanes = (free: Lane): Lane[] => ALL_LANES.filter((lane) => lane !== free);

const single = (id: ObstacleKind, weight: number): PatternDef => ({
  id,
  weight,
  minDistance: 0,
  build: ({ rng }) => [
    obstacle(id, 0, id === 'barrier' ? ALL_LANES : twoLanes(rng.pick(ALL_LANES))),
  ],
});

/** Une ou deux voies bouchées : il en reste toujours une libre. */
const pillarLanes = (rng: Rng, count: number): Lane[] => {
  const free = rng.pick(ALL_LANES);
  const blocked = ALL_LANES.filter((lane) => lane !== free);
  return count === 2 ? blocked : [rng.pick(blocked)];
};

const pair = (id: string, a: ObstacleKind, b: ObstacleKind): PatternDef => ({
  id,
  weight: 2,
  minDistance: combo,
  build: ({ rng, speed }) => {
    const [first, second] = rng.next() < 0.5 ? [a, b] : [b, a];
    const free = rng.pick(ALL_LANES);
    // La seconde voie libre est la même ou la voisine : un seul glissement suffit.
    const next = rng.pick(ALL_LANES.filter((lane) => Math.abs(lane - free) <= 1));
    return [
      obstacle(first, 0, twoLanes(free)),
      obstacle(second, speed * rng.range(0.5, 0.65), twoLanes(next)),
    ];
  },
});

/** Eau et lave : plus longues que le plus long saut. */
const liquid = (kind: 'water' | 'lava'): PatternDef => ({
  id: kind,
  weight: 2,
  minDistance: combo,
  needsFlat: true,
  build: ({ rng, speed }) => {
    const airtime = (2 * JUMP_VELOCITY.wood) / GRAVITY;
    return [{ kind, at: 0, length: speed * airtime + GENERATOR.zoneExtraLength, lanes: twoLanes(rng.pick(ALL_LANES)) }];
  },
});

export const PATTERNS: readonly PatternDef[] = [
  single('glass', 3),
  single('electric', 3),
  single('highBarrier', 3),
  single('barrier', 2),
  {
    id: 'pillars',
    weight: 3,
    minDistance: 0,
    build: ({ rng }) => [obstacle('pillar', 0, pillarLanes(rng, rng.int(1, 2)))],
  },
  {
    id: 'gap',
    weight: 2,
    minDistance: 0,
    build: ({ rng }) => [{ kind: 'gap', at: 0, length: rng.range(...GENERATOR.gapLength) }],
  },
  liquid('water'),
  liquid('lava'),
  pair('glassElectric', 'glass', 'electric'),
  pair('electricHigh', 'electric', 'highBarrier'),
  pair('glassHigh', 'glass', 'highBarrier'),
  {
    id: 'pillarsBarrier',
    weight: 2,
    minDistance: combo,
    build: ({ rng, speed }) => [
      obstacle('pillar', 0, pillarLanes(rng, 2)),
      obstacle('barrier', speed * rng.range(0.55, 0.75)),
    ],
  },
];

export function createGenerator(seed: number, path: Path): Generator {
  const rng = createRng(deriveSeed(seed, 'obstacles'));
  const coinRng = createRng(deriveSeed(seed, 'coins'));
  /** Fin du terrain déjà rempli. */
  let cursor: number = GENERATOR.firstObstacleS;
  let previous: PlacedHazard | null = null;
  let restFactor = 1;
  let nextId = 0;

  function place(pieces: Piece[], start: number): PlacedHazard[] {
    return pieces.map((piece) => {
      const s0 = start + piece.at;
      return !('length' in piece)
        ? { kind: piece.kind, s0, s1: s0, lanes: piece.lanes }
        : { kind: piece.kind, s0, s1: s0 + piece.length, lanes: piece.lanes ?? [...ALL_LANES] };
    });
  }

  const nearPortal = ({ s0, s1 }: PlacedHazard) => {
    const portal = Math.round(s0 / PORTAL_EVERY) * PORTAL_EVERY;
    return portal > 0 && s1 > portal - PORTAL_CLEAR_BEFORE && s0 < portal + PORTAL_CLEAR_AFTER;
  };

  const isFair = (hazards: PlacedHazard[]) =>
    !hazards.some(nearPortal) &&
    validate(hazards, path, previous ?? undefined).length === 0;

  function tryPattern(def: PatternDef, start: number): PlacedHazard[] | null {
    const pieces = def.build({ rng, speed: maxSpeedAt(start) });
    for (const offset of GENERATOR.retryOffsets) {
      let at = start + offset;
      if (def.needsFlat) {
        const length = 'length' in pieces[0] ? pieces[0].length : 0;
        const flat = path.findFlat(at, length + 2);
        if (flat.s0 - at > GENERATOR.maxFlatDetour) return null;
        at = flat.s0 + 1;
      }
      const hazards = place(pieces, at);
      if (isFair(hazards)) return hazards;
    }
    return null;
  }

  /** Une ligne de pièces dans le repos, là où la balle roule au sol. */
  function coinLine(from: number, to: number): Chunk['coins'] {
    const spacing = GENERATOR.coinSpacing;
    const count = Math.min(Math.floor((to - from) / spacing), GENERATOR.maxCoinsPerLine);
    const lane = coinRng.pick(ALL_LANES);
    if (coinRng.next() >= GENERATOR.coinChance || count < 3) return [];
    const coins: Chunk['coins'] = [];
    for (let i = 0; i < count; i++) {
      const s = from + i * spacing;
      // Après une crête, la balle vole au-dessus des pièces.
      if (!hasCrest(path, s - maxSpeedAt(s) * GENERATOR.crestClearTimeJump, s)) {
        coins.push({ s, lane });
      }
    }
    return coins;
  }

  function next(): Chunk {
    path.ensure(cursor + GENERATOR.ahead);
    const speed = maxSpeedAt(cursor);
    const rest = speed * rng.range(...GENERATOR.restTime) * restFactor;
    let start = previous ? cursor + rest : cursor;
    // Trop près d'un portail pour un pattern entier : on reprend après.
    const portal = Math.ceil((start - PORTAL_CLEAR_AFTER) / PORTAL_EVERY) * PORTAL_EVERY;
    if (portal > 0 && start > portal - 50) start = portal + PORTAL_CLEAR_AFTER;

    const available = PATTERNS.filter((def) => start >= def.minDistance);
    for (let attempt = 0; attempt < GENERATOR.maxAttempts; attempt++) {
      const def = rng.weighted(available);
      const hazards = tryPattern(def, start);
      if (!hazards) continue;

      const first = hazards[0];
      const coins = coinLine(cursor + speed * 0.2, first.s0 - speed * GENERATOR.reactionTime);
      previous = hazards[hazards.length - 1];
      cursor = previous.s1;
      restFactor = hazards.length > 1 ? GENERATOR.comboRestFactor : 1;
      return { pattern: def.id, hazards, coins };
    }

    // Aucun pattern ne convient à ce terrain : on laisse un tronçon vide.
    const coins = coinLine(cursor + speed * 0.2, cursor + GENERATOR.emptyLength);
    cursor += GENERATOR.emptyLength;
    restFactor = 0;
    return { pattern: null, hazards: [], coins };
  }

  function update(ballS: number, world: World): void {
    while (cursor < ballS + GENERATOR.ahead) {
      const chunk = next();
      for (const { kind, s0, s1, lanes } of chunk.hazards) {
        if (kind === 'water' || kind === 'lava' || kind === 'gap') {
          world.zones.push({ id: nextId++, kind, s0, s1, lanes });
        } else {
          world.obstacles.push({ id: nextId++, kind, s: s0, lanes, broken: false });
        }
      }
      for (const { s, lane } of chunk.coins) {
        world.coins.push({ id: nextId++, s, lane, taken: false });
      }
    }
  }

  return { next, update };
}
