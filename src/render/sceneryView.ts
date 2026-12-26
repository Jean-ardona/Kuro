/** Décor Métal : une ville dans le ciel, en formes simples instanciées. */

import {
  BoxGeometry,
  Group,
  IcosahedronGeometry,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Vector3,
} from 'three';
import { COLORS, RENDER } from '../game/config';
import { createTrackSample } from '../game/path';
import { deriveSeed } from '../game/rng';
import type { Material } from '../game/types';
import { addInstance, createInstances } from './view';
import type { View } from './view';

const SPACING = 8;
const CAPACITY = 2 * Math.ceil((RENDER.drawBehind + RENDER.drawAhead) / SPACING) + 4;
const CLOUD_LOBES = 3;

export function createSceneryView(): View {
  const boxGeometry = new BoxGeometry(1, 1, 1);
  const cloudGeometry = new IcosahedronGeometry(1, 1);
  const towerMaterial = new MeshLambertMaterial({ color: COLORS.metalTower });
  const platformMaterial = new MeshLambertMaterial({ color: COLORS.metalPlatform });
  const cloudMaterial = new MeshLambertMaterial({ color: COLORS.metalCloud, flatShading: true });
  const glowMaterial = new MeshBasicMaterial({ color: COLORS.metalTowerGlow });

  const towers = createInstances(boxGeometry, towerMaterial, CAPACITY);
  const platforms = createInstances(boxGeometry, platformMaterial, CAPACITY);
  const clouds = createInstances(cloudGeometry, cloudMaterial, CAPACITY * CLOUD_LOBES);
  const lights = createInstances(boxGeometry, glowMaterial, CAPACITY);
  const meshes = [towers, platforms, clouds, lights];
  const object = new Group();
  object.add(...meshes);

  const frame = createTrackSample();
  const lastOrigin = new Vector3();
  let lastSlot = NaN;
  let lastMaterial: Material | null = null;

  /** Nombre dans [0, 1[ propre à un emplacement : le décor ne change pas d'une image à l'autre. */
  const noise = (slot: number, salt: string) => deriveSeed(slot, salt) / 4294967296;

  return {
    object,
    update(game, origin) {
      const material = game.ball.material;
      const first = Math.floor((game.ball.s - RENDER.drawBehind) / SPACING);
      const changed =
        first !== lastSlot || !origin.equals(lastOrigin) || material !== lastMaterial;
      object.visible = material === 'metal';
      if (!changed) return;

      lastSlot = first;
      lastOrigin.copy(origin);
      lastMaterial = material;
      for (const mesh of meshes) mesh.count = 0;

      // Les autres décors arriveront avec leurs propres étapes.
      if (object.visible) {
        const last = Math.floor((game.ball.s + RENDER.drawAhead) / SPACING);
        for (let slot = first; slot <= last; slot++) {
          for (const side of [-1, 1]) {
            const key = slot * 2 + (side + 1) / 2;
            const s = slot * SPACING + noise(key, 'along') * SPACING;
            game.path.sample(s, frame);

            // Une tour basse ou haute de chaque côté, toujours hors de la piste.
            const towerX = side * (6 + noise(key, 'towerX') * 10);
            const towerWidth = 2 + noise(key, 'towerWidth') * 2.5;
            const towerHeight = 10 + noise(key, 'towerHeight') * 16;
            const towerDepth = 2 + noise(key, 'towerDepth') * 3;
            // Les tours s'arrêtent près de la piste pour ne pas masquer les obstacles.
            const towerTop = -3 + noise(key, 'towerTop') * 4;
            const towerBase = towerTop - towerHeight;
            addInstance(
              towers,
              frame,
              origin,
              towerX,
              towerBase + towerHeight / 2,
              towerWidth,
              towerHeight,
              towerDepth,
            );
            // Une fine lueur bleue sur la face tournée vers la piste.
            addInstance(
              lights,
              frame,
              origin,
              towerX - side * (towerWidth / 2 + 0.04),
              towerBase + towerHeight * 0.55,
              0.08,
              towerHeight * 0.65,
              towerDepth * 1.02,
            );

            // Des plateformes flottantes complètent la ville sans encombrer les voies.
            const platformX = side * (5 + noise(key, 'platformX') * 9);
            const platformWidth = 2.5 + noise(key, 'platformWidth') * 2.5;
            const platformDepth = 3 + noise(key, 'platformDepth') * 4;
            const platformY = -2.5 - noise(key, 'platformY') * 4;
            addInstance(
              platforms,
              frame,
              origin,
              platformX,
              platformY,
              platformWidth,
              0.3,
              platformDepth,
            );

            // Trois lobes forment un nuage simple, avec une silhouette variée.
            const cloudX = side * (7 + noise(key, 'cloudX') * 10);
            const cloudY = 2 + noise(key, 'cloudY') * 7;
            const cloudSize = 0.7 + noise(key, 'cloudSize') * 0.8;
            addInstance(
              clouds,
              frame,
              origin,
              cloudX,
              cloudY,
              cloudSize * 1.4,
              cloudSize * 0.55,
              cloudSize,
            );
            addInstance(
              clouds,
              frame,
              origin,
              cloudX - side * cloudSize * 0.8,
              cloudY + cloudSize * 0.12,
              cloudSize * 0.9,
              cloudSize * 0.45,
              cloudSize * 0.8,
            );
            addInstance(
              clouds,
              frame,
              origin,
              cloudX + side * cloudSize * 0.8,
              cloudY + cloudSize * 0.12,
              cloudSize * 0.9,
              cloudSize * 0.45,
              cloudSize * 0.8,
            );
          }
        }
      }
      for (const mesh of meshes) mesh.instanceMatrix.needsUpdate = true;
    },
    reset() {
      lastSlot = NaN;
      lastMaterial = null;
    },
    dispose() {
      for (const mesh of meshes) mesh.dispose();
      boxGeometry.dispose();
      cloudGeometry.dispose();
      for (const material of [towerMaterial, platformMaterial, cloudMaterial, glowMaterial]) {
        material.dispose();
      }
    },
  };
}
