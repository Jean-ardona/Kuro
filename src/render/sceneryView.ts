/** Décor provisoire : sapins et rochers instanciés de chaque côté de la piste. */

import {
  ConeGeometry,
  CylinderGeometry,
  DodecahedronGeometry,
  Group,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { COLORS, RENDER } from '../game/config';
import { createTrackSample } from '../game/path';
import { deriveSeed } from '../game/rng';
import { addInstance, createInstances } from './view';
import type { View } from './view';

const SPACING = 5;
const CAPACITY = 2 * Math.ceil((RENDER.drawBehind + RENDER.drawAhead) / SPACING) + 4;

export function createSceneryView(): View {
  const trunkGeometry = new CylinderGeometry(0.16, 0.2, 0.8, 6);
  const treeGeometry = new ConeGeometry(0.9, 2.2, 7);
  const rockGeometry = new DodecahedronGeometry(0.7);
  const trunkMaterial = new MeshLambertMaterial({ color: COLORS.trunk });
  const treeMaterial = new MeshLambertMaterial({ color: COLORS.tree });
  const rockMaterial = new MeshLambertMaterial({ color: COLORS.rock, flatShading: true });

  const trunks = createInstances(trunkGeometry, trunkMaterial, CAPACITY);
  const trees = createInstances(treeGeometry, treeMaterial, CAPACITY);
  const rocks = createInstances(rockGeometry, rockMaterial, CAPACITY);
  const meshes = [trunks, trees, rocks];
  const object = new Group();
  object.add(...meshes);

  const frame = createTrackSample();
  const lastOrigin = new Vector3();
  let lastSlot = NaN;

  /** Nombre dans [0, 1[ propre à un emplacement : le décor ne change pas d'une image à l'autre. */
  const noise = (slot: number, salt: string) => deriveSeed(slot, salt) / 4294967296;

  return {
    object,
    update(game, origin) {
      const first = Math.floor((game.ball.s - RENDER.drawBehind) / SPACING);
      // Le décor est immobile : on ne le réécrit que lorsqu'il change.
      if (first === lastSlot && origin.equals(lastOrigin)) return;
      lastSlot = first;
      lastOrigin.copy(origin);

      for (const mesh of meshes) mesh.count = 0;
      const last = Math.floor((game.ball.s + RENDER.drawAhead) / SPACING);
      for (let slot = first; slot <= last; slot++) {
        for (const side of [-1, 1]) {
          const key = slot * 2 + (side + 1) / 2;
          game.path.sample(slot * SPACING + noise(key, 'along') * SPACING, frame);
          const x = side * (4.2 + noise(key, 'across') * 11);
          const size = 0.7 + noise(key, 'size') * 0.8;
          const base = -RENDER.groundDrop;
          if (noise(key, 'kind') < 0.65) {
            addInstance(trunks, frame, origin, x, base + 0.4 * size, size, size, size);
            addInstance(trees, frame, origin, x, base + 1.8 * size, size, size, size);
          } else {
            addInstance(rocks, frame, origin, x, base + 0.3 * size, size, size * 0.7, size);
          }
        }
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    },
    reset() {
      lastSlot = NaN;
    },
    dispose() {
      for (const mesh of meshes) mesh.dispose();
      for (const g of [trunkGeometry, treeGeometry, rockGeometry]) g.dispose();
      for (const m of [trunkMaterial, treeMaterial, rockMaterial]) m.dispose();
    },
  };
}
