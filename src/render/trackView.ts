/** Piste en tronçons recyclés : route quadrillée, rebords, terrain, eau, lave et trous. */

import {
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
} from 'three';
import { COLORS, LANE_X, RENDER, TRACK_WIDTH, TRACK_LOOK, WORLD_LOOK } from '../game/config';
import { createTrackSample } from '../game/path';
import type { GameState } from '../game/simulation';
import type { Material, Zone } from '../game/types';
import { color } from './view';
import type { View } from './view';

const MAX_ROWS = Math.ceil(RENDER.chunkLength / RENDER.chunkRowSpacing) + 24;
const half = TRACK_WIDTH / 2;
const drop = -RENDER.groundDrop;

/** Bande en travers de la piste : de (x0, y0) à (x1, y1), de la gauche vers la droite. */
interface Strip {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  color: string;
}

const strip = (x0: number, y0: number, x1: number, y1: number, c: string): Strip => ({
  x0,
  y0,
  x1,
  y1,
  color: c,
});

const rimOut = half + 0.28;
/** Bords et sol de part et d'autre de la piste, selon la matière de la balle. */
const buildSides = (ground: string | null, rim: string): Strip[] => {
  const rims: Strip[] = [
    strip(-rimOut, drop, -rimOut, 0.14, rim),
    strip(-rimOut, 0.14, -half, 0.14, rim),
    strip(-half, 0.14, -half, -0.3, rim),
    strip(half, -0.3, half, 0.14, rim),
    strip(half, 0.14, rimOut, 0.14, rim),
    strip(rimOut, 0.14, rimOut, drop, rim),
  ];
  // Sans sol latéral, la piste Métal flotte au milieu du ciel.
  if (!ground) return rims;
  return [
    strip(-RENDER.groundWidth, drop, -rimOut, drop, ground),
    ...rims,
    strip(rimOut, drop, RENDER.groundWidth, drop, ground),
  ];
};
const SIDES: Record<Material, Strip[]> = {
  metal: buildSides(TRACK_LOOK.metal.ground, TRACK_LOOK.metal.rim),
  stone: buildSides(TRACK_LOOK.stone.ground, TRACK_LOOK.stone.rim),
  wood: buildSides(TRACK_LOOK.wood.ground, TRACK_LOOK.wood.rim),
};
const SIDE_STRIP_COUNT = Math.max(...Object.values(SIDES).map((strips) => strips.length));
// Deux bandes translucides simulent le halo des rebords Métal sans post-traitement.
const HALO = [
  strip(-rimOut - 0.22, 0.17, -rimOut + 0.02, 0.17, TRACK_LOOK.metal.rim),
  strip(rimOut - 0.02, 0.17, rimOut + 0.22, 0.17, TRACK_LOOK.metal.rim),
];
// Une bande par voie, pour que l'eau et la lave puissent n'en couvrir que deux.
const EDGES = [-half, (LANE_X[0] + LANE_X[1]) / 2, (LANE_X[1] + LANE_X[2]) / 2, half];
const lanesStrips = (y: number, c: string) =>
  [0, 1, 2].map((i) => strip(EDGES[i], y, EDGES[i + 1], y, c));
const ROAD = lanesStrips(0, COLORS.road);
const LIQUID = lanesStrips(-0.12, COLORS.water);

/** Ruban à capacité fixe, réécrit sur place quand le tronçon est recyclé. */
function createRibbon(strips: number) {
  // Chaque intervalle a ses 4 sommets : il peut ainsi avoir sa couleur, ou être omis.
  const vertices = (MAX_ROWS - 1) * strips * 4;
  const geometry = new BufferGeometry();
  const attribute = (size: number) => new BufferAttribute(new Float32Array(vertices * size), size);
  const position = attribute(3);
  const normal = attribute(3);
  const uv = attribute(2);
  const tint = attribute(3);
  const index = new BufferAttribute(new Uint16Array((MAX_ROWS - 1) * strips * 6), 1);
  geometry.setAttribute('position', position);
  geometry.setAttribute('normal', normal);
  geometry.setAttribute('uv', uv);
  geometry.setAttribute('color', tint);
  geometry.setIndex(index);
  return { geometry, position, normal, uv, tint, index };
}

/** Dalles répétées le long de la piste, avec des joints bleutés. */
function createGridTexture(base: string, line: string): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.fillStyle = base;
  context.fillRect(0, 0, size, size);
  context.fillStyle = line;
  // Séparations des voies, à mi-chemin entre leurs centres.
  for (const x of [(LANE_X[0] + LANE_X[1]) / 2, (LANE_X[1] + LANE_X[2]) / 2]) {
    context.fillRect((x / TRACK_WIDTH + 0.5) * size - 2, 0, 4, size);
  }
  // Joint transversal des dalles.
  context.fillRect(0, 0, size, 5);
  const texture = new CanvasTexture(canvas);
  texture.wrapS = texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

export function createTrackView(): View {
  const texture = createGridTexture(COLORS.road, COLORS.roadLine);
  const metalTexture = createGridTexture(COLORS.metalTile, COLORS.metalTileLine);
  const roadMaterial = new MeshLambertMaterial({ map: texture });
  const sideMaterial = new MeshLambertMaterial({ vertexColors: true });
  // Bords lumineux (Métal) : non éclairé, donc toujours pleinement bleus.
  const glowMaterial = new MeshBasicMaterial({ vertexColors: true, toneMapped: false });
  const haloMaterial = new MeshBasicMaterial({
    color: TRACK_LOOK.metal.rim,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
    side: DoubleSide,
    toneMapped: false,
  });
  const liquidMaterial = new MeshBasicMaterial({ vertexColors: true });
  const object = new Group();

  const count = Math.ceil((RENDER.drawBehind + RENDER.drawAhead) / RENDER.chunkLength) + 2;
  const chunks = Array.from({ length: count }, () => {
    const road = createRibbon(ROAD.length);
    const sides = createRibbon(SIDE_STRIP_COUNT);
    const liquid = createRibbon(LIQUID.length);
    const halo = createRibbon(HALO.length);
    const group = new Group();
    const meshes = [
      new Mesh(road.geometry, roadMaterial),
      new Mesh(sides.geometry, sideMaterial),
      new Mesh(liquid.geometry, liquidMaterial),
      new Mesh(halo.geometry, haloMaterial),
    ];
    group.add(...meshes);
    group.visible = false;
    object.add(group);
    return { index: NaN, anchor: new Vector3(), group, road, sides, liquid, halo, meshes };
  });

  const frame = createTrackSample();
  const rows = new Float64Array(MAX_ROWS);
  const tint = color('#000');
  let lastMaterial: Material | null = null;
  type Ribbon = ReturnType<typeof createRibbon>;

  /** Découpe le tronçon en rangées, avec une rangée exacte à chaque bord de zone. */
  function fillRows(start: number, zones: readonly Zone[]): number {
    const end = start + RENDER.chunkLength;
    let n = 0;
    for (let s = start; s <= end; s += RENDER.chunkRowSpacing) rows[n++] = s;
    for (const zone of zones) {
      for (const edge of [zone.s0, zone.s1]) {
        if (edge > start && edge < end && n < MAX_ROWS) rows[n++] = edge;
      }
    }
    rows.subarray(0, n).sort();
    return n;
  }

  /**
   * Écrit les bandes d'un ruban. `segment` dit, pour chaque intervalle entre deux rangées,
   * de quelle couleur le dessiner, ou `null` pour ne pas le dessiner.
   */
  function writeRibbon(
    ribbon: Ribbon,
    strips: Strip[],
    n: number,
    start: number,
    anchor: Vector3,
    path: GameState['path'],
    segment: (middle: number, lane: number) => string | null | undefined,
  ): void {
    let v = 0;
    let i = 0;
    for (const [lane, { x0, y0, x1, y1, color: base }] of strips.entries()) {
      const length = Math.hypot(x1 - x0, y1 - y0);
      // Normale de la bande dans le plan de coupe.
      const nx = (y0 - y1) / length;
      const ny = (x1 - x0) / length;
      for (let row = 0; row < n - 1; row++) {
        const fill = segment((rows[row] + rows[row + 1]) / 2, lane);
        if (fill === null) continue;
        tint.set(fill ?? base);
        for (const s of [rows[row], rows[row + 1]]) {
          path.sample(s, frame);
          for (const [x, y] of [
            [x0, y0],
            [x1, y1],
          ]) {
            ribbon.position.setXYZ(
              v,
              frame.pos.x + frame.right.x * x + frame.up.x * y - anchor.x,
              frame.pos.y + frame.right.y * x + frame.up.y * y - anchor.y,
              frame.pos.z + frame.right.z * x + frame.up.z * y - anchor.z,
            );
            ribbon.normal.setXYZ(
              v,
              frame.right.x * nx + frame.up.x * ny,
              frame.right.y * nx + frame.up.y * ny,
              frame.right.z * nx + frame.up.z * ny,
            );
            ribbon.uv.setXY(v, x / TRACK_WIDTH + 0.5, (s - start) / 2);
            ribbon.tint.setXYZ(v, tint.r, tint.g, tint.b);
            v++;
          }
        }
        // v - 4 .. v - 1 : gauche et droite de la rangée, puis de la suivante.
        for (const offset of [4, 3, 2, 3, 1, 2]) ribbon.index.setX(i++, v - offset);
      }
    }
    ribbon.geometry.setDrawRange(0, i);
    ribbon.geometry.computeBoundingSphere();
    for (const attribute of [ribbon.position, ribbon.normal, ribbon.uv, ribbon.tint]) {
      attribute.needsUpdate = true;
    }
    ribbon.index.needsUpdate = true;
  }

  function build(chunk: (typeof chunks)[number], index: number, game: GameState): void {
    const { path, zones } = game;
    const start = index * RENDER.chunkLength;
    const n = fillRows(start, zones);
    chunk.index = index;
    chunk.anchor.copy(path.sample(start, frame).pos);

    const zoneAt = (s: number, lane: number) =>
      zones.find((z) => s >= z.s0 && s <= z.s1 && (z.lanes?.some((l) => l === lane) ?? true))?.kind;
    const { anchor } = chunk;
    const look = TRACK_LOOK[game.ball.material];
    // Les bords lumineux (Métal) ignorent l'éclairage : ils restent pleinement bleus.
    chunk.meshes[1].material = look.glow ? glowMaterial : sideMaterial;
    writeRibbon(chunk.road, ROAD, n, start, anchor, path, (s, lane) =>
      zoneAt(s, lane) ? null : undefined,
    );
    writeRibbon(chunk.sides, SIDES[game.ball.material], n, start, anchor, path, () => undefined);
    writeRibbon(chunk.liquid, LIQUID, n, start, anchor, path, (s, lane) => {
      const kind = zoneAt(s, lane);
      return kind ? COLORS[kind] : null;
    });
    if (look.glow) {
      writeRibbon(chunk.halo, HALO, n, start, anchor, path, () => undefined);
      chunk.meshes[3].visible = chunk.halo.geometry.drawRange.count > 0;
    } else {
      chunk.halo.geometry.setDrawRange(0, 0);
      chunk.meshes[3].visible = false;
    }
    // Un ruban vide (pas de zone ici) ne coûte pas d'appel de dessin.
    chunk.meshes[2].visible = chunk.liquid.geometry.drawRange.count > 0;
    chunk.group.visible = true;
  }

  return {
    object,
    update(game, origin) {
      const material = game.ball.material;
      if (material !== lastMaterial) {
        lastMaterial = material;
        roadMaterial.map = material === 'metal' ? metalTexture : texture;
        roadMaterial.needsUpdate = true;
        // Les couleurs latérales et le matériau des rebords changent avec la matière.
        for (const chunk of chunks) {
          chunk.index = NaN;
          chunk.group.visible = false;
        }
      }
      roadMaterial.color.set(WORLD_LOOK[material].road);
      const first = Math.floor((game.ball.s - RENDER.drawBehind) / RENDER.chunkLength);
      const last = Math.floor((game.ball.s + RENDER.drawAhead) / RENDER.chunkLength);
      for (let index = first; index <= last; index++) {
        const slot = chunks[((index % count) + count) % count];
        if (slot.index !== index) build(slot, index, game);
      }
      for (const chunk of chunks) chunk.group.position.copy(chunk.anchor).sub(origin);
    },
    reset() {
      lastMaterial = null;
      for (const chunk of chunks) {
        chunk.index = NaN;
        chunk.group.visible = false;
      }
    },
    dispose() {
      for (const chunk of chunks) {
        for (const mesh of chunk.meshes) mesh.geometry.dispose();
      }
      for (const material of [
        roadMaterial,
        sideMaterial,
        glowMaterial,
        haloMaterial,
        liquidMaterial,
      ]) {
        material.dispose();
      }
      texture.dispose();
      metalTexture.dispose();
    },
  };
}
