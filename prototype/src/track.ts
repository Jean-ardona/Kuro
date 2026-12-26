// Génération procédurale de la piste. Les positions sont des distances "d" le long
// de la piste (d = 0 au départ, croissant vers l'avant). En 3D, z = -d.

export type FloorKind = 'ground' | 'water' | 'lava';
export interface Floor {
  id: number;
  kind: FloorKind;
  d0: number;
  d1: number;
}

export type ObstacleKind = 'pillar' | 'barrier' | 'highBarrier' | 'glass' | 'electric';
export interface Obstacle {
  id: number;
  kind: ObstacleKind;
  d: number;
  lanes: number[];
  broken: boolean;
}

export interface Coin {
  id: number;
  d: number;
  lane: number;
  taken: boolean;
}

export type DecorKind = 'tree' | 'rock' | 'house';
export interface Decor {
  id: number;
  kind: DecorKind;
  d: number;
  x: number;
  scale: number;
  rotation: number;
}

/** Profondeur de collision de chaque obstacle. */
export const OBSTACLE_DEPTH: Record<ObstacleKind, number> = {
  pillar: 1,
  barrier: 0.35,
  highBarrier: 0.35,
  glass: 0.25,
  electric: 0.25,
};
export const BARRIER_HEIGHT = 0.45;
/** La Pierre monte à 0,86 au maximum, le Métal à 1,25 et le Bois à 1,74. */
export const HIGH_BARRIER_HEIGHT = 1;

const ALL_LANES = [0, 1, 2];
const rand = (a: number, b: number) => a + Math.random() * (b - a);
const randLane = () => Math.floor(Math.random() * 3);

interface Pattern {
  weight: number;
  run: () => void;
}

export class Track {
  floors: Floor[] = [];
  obstacles: Obstacle[] = [];
  coins: Coin[] = [];
  decor: Decor[] = [];

  private cursor = -25;
  private nextId = 1;
  private lastPattern = '';

  constructor() {
    // La piste commence derrière la balle pour que la caméra ne voie pas le vide.
    this.ground(55, false);
  }

  floorAt(d: number): Floor | null {
    for (const f of this.floors) {
      if (d >= f.d0 - 0.2 && d <= f.d1 + 0.2) return f;
    }
    return null;
  }

  /** Génère la piste jusqu'à `until`. Retourne true si du contenu a été ajouté. */
  ensure(until: number, speed: number, distance: number): boolean {
    let added = false;
    while (this.cursor < until) {
      this.spawnPattern(speed, distance);
      added = true;
    }
    return added;
  }

  /** Supprime ce qui est derrière la balle. Retourne true si quelque chose a été supprimé. */
  cleanup(behind: number): boolean {
    const before = this.count();
    this.floors = this.floors.filter((f) => f.d1 > behind);
    this.obstacles = this.obstacles.filter((o) => o.d > behind);
    this.coins = this.coins.filter((c) => c.d > behind && !c.taken);
    this.decor = this.decor.filter((x) => x.d > behind);
    return this.count() !== before;
  }

  private count() {
    return this.floors.length + this.obstacles.length + this.coins.length + this.decor.length;
  }

  private id() {
    return this.nextId++;
  }

  private spawnPattern(speed: number, distance: number) {
    // L'espace entre les patterns diminue avec la distance parcourue.
    const lead = Math.max(4, 10 - distance / 150);
    // Les zones d'eau et de lave sont trop longues pour être sautées.
    const hazardLen = speed * 0.65 + 4;
    const gapLen = Math.min(7, Math.max(3, speed * 0.25));

    // Obstacle seul, sur 8 unités de piste.
    const single = (kind: ObstacleKind, lanes?: number[], coins = false) => () => {
      const s = this.cursor;
      this.ground(8, false);
      this.obstacle(kind, s + 4, lanes);
      if (coins) this.coinLine(s + 5, randLane(), 3);
    };
    // Deux obstacles proches : il faut trouver la matière qui passe les deux.
    const pair = (a: ObstacleKind, b: ObstacleKind) => () => {
      const s = this.cursor;
      this.ground(11, false);
      this.obstacle(a, s + 3);
      this.obstacle(b, s + 8);
    };
    const hazard = (kind: FloorKind) => () => {
      this.ground(3, false);
      this.hazard(kind, hazardLen, true);
      this.ground(3, false);
    };

    const patterns: Record<string, Pattern> = {
      pillars: {
        weight: 3,
        run: () => {
          const s = this.cursor;
          this.ground(8, false);
          const blocked = Math.random() < 0.5 ? [randLane()] : this.twoLanes();
          this.obstacle('pillar', s + 4, blocked);
          const free = ALL_LANES.filter((l) => !blocked.includes(l));
          this.coinLine(s + 1, free[Math.floor(Math.random() * free.length)], 5);
        },
      },
      barrier: { weight: 2, run: single('barrier') },
      gap: {
        weight: 2,
        run: () => {
          this.ground(3, false);
          this.cursor += gapLen;
          this.ground(4, false);
        },
      },
      glass: { weight: 3, run: single('glass', undefined, true) },
      electric: { weight: 3, run: single('electric') },
      highBarrier: { weight: 3, run: single('highBarrier') },
      // Rares : une seule matière passe.
      water: { weight: 1, run: hazard('water') },
      lava: { weight: 1, run: hazard('lava') },
    };

    if (distance > 250) {
      Object.assign(patterns, {
        glassElectric: { weight: 2, run: pair('glass', 'electric') }, // Pierre
        electricHigh: { weight: 2, run: pair('electric', 'highBarrier') }, // Bois
        glassHigh: { weight: 2, run: pair('glass', 'highBarrier') }, // Métal
        pillarsBarrier: {
          weight: 2,
          run: () => {
            const s = this.cursor;
            this.ground(12, false);
            this.obstacle('pillar', s + 3, this.twoLanes());
            this.obstacle('barrier', s + 9);
          },
        },
      } satisfies Record<string, Pattern>);
    }
    if (distance > 500) {
      Object.assign(patterns, {
        glassWater: {
          weight: 1,
          run: () => {
            const s = this.cursor;
            this.ground(9, false);
            this.obstacle('glass', s + 3);
            this.hazard('water', hazardLen, false);
            this.ground(3, false);
          },
        },
        lavaElectric: {
          weight: 1,
          run: () => {
            this.ground(2, false);
            this.hazard('lava', hazardLen, false);
            const s = this.cursor;
            this.ground(8, false);
            this.obstacle('electric', s + 5);
          },
        },
      } satisfies Record<string, Pattern>);
    }

    const entries = Object.entries(patterns).filter(([n]) => n !== this.lastPattern);
    const total = entries.reduce((sum, [, p]) => sum + p.weight, 0);
    let roll = Math.random() * total;
    let chosen = entries[0];
    for (const entry of entries) {
      roll -= entry[1].weight;
      if (roll <= 0) {
        chosen = entry;
        break;
      }
    }
    this.lastPattern = chosen[0];

    this.ground(lead, true);
    chosen[1].run();
  }

  private twoLanes(): number[] {
    const free = randLane();
    return ALL_LANES.filter((l) => l !== free);
  }

  private ground(len: number, coins: boolean) {
    const d0 = this.cursor;
    this.floors.push({ id: this.id(), kind: 'ground', d0, d1: d0 + len });

    for (const side of [-1, 1]) {
      let k = rand(0, 4);
      while (k < len) {
        const r = Math.random();
        const kind: DecorKind = r < 0.5 ? 'tree' : r < 0.8 ? 'rock' : 'house';
        this.decor.push({
          id: this.id(),
          kind,
          d: d0 + k,
          x: side * rand(3.3, 10),
          scale: rand(0.7, 1.5),
          rotation: rand(0, Math.PI * 2),
        });
        k += rand(4, 8);
      }
    }

    if (coins && len >= 7 && Math.random() < 0.5) {
      this.coinLine(d0 + 1.5, randLane(), Math.floor((len - 2) / 1.6));
    }
    this.cursor += len;
  }

  private hazard(kind: FloorKind, len: number, coins: boolean) {
    const d0 = this.cursor;
    this.floors.push({ id: this.id(), kind, d0, d1: d0 + len });
    if (coins) this.coinLine(d0 + 1.5, randLane(), Math.floor((len - 2) / 1.6));
    this.cursor += len;
  }

  private obstacle(kind: ObstacleKind, d: number, lanes: number[] = ALL_LANES) {
    this.obstacles.push({ id: this.id(), kind, d, lanes, broken: false });
  }

  private coinLine(d: number, lane: number, n: number) {
    for (let i = 0; i < n; i++) {
      this.coins.push({ id: this.id(), d: d + i * 1.6, lane, taken: false });
    }
  }
}
