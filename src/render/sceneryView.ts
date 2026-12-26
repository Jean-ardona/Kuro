/** Décor Métal : une ville dans le ciel, en formes simples instanciées. */

import {
  BoxGeometry,
  ConeGeometry,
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
const SIDE_SLOT_CAPACITY =
  2 * (Math.ceil((RENDER.drawBehind + RENDER.drawAhead) / SPACING) + 2);
const CLOUD_LOBES = 3;
const TOWER_LIGHTS = 3;

export function createSceneryView(): View {
  const boxGeometry = new BoxGeometry(1, 1, 1);
  const spireGeometry = new ConeGeometry(0.5, 1, 6);
  const cloudGeometry = new IcosahedronGeometry(1, 1);

  const towerMaterial = new MeshLambertMaterial({ color: COLORS.metalTower });
  const farTowerMaterial = new MeshLambertMaterial({ color: COLORS.metalTowerFar });
  const topMaterial = new MeshLambertMaterial({ color: COLORS.metalTowerTop });
  const platformMaterial = new MeshLambertMaterial({ color: COLORS.metalPlatform });
  const legMaterial = new MeshLambertMaterial({ color: COLORS.metalPlatformLeg });
  const cloudMaterial = new MeshLambertMaterial({
    color: COLORS.metalCloud,
    emissive: COLORS.metalCloudShade,
    emissiveIntensity: 0.18,
    flatShading: true,
  });
  const glowMaterial = new MeshBasicMaterial({
    color: COLORS.metalTowerGlow,
    toneMapped: false,
  });

  // Chaque capacité couvre exactement les instances écrites pour un emplacement latéral.
  const towers = createInstances(boxGeometry, towerMaterial, SIDE_SLOT_CAPACITY);
  const farTowers = createInstances(boxGeometry, farTowerMaterial, SIDE_SLOT_CAPACITY);
  const tops = createInstances(boxGeometry, topMaterial, SIDE_SLOT_CAPACITY * 2);
  const spires = createInstances(spireGeometry, topMaterial, SIDE_SLOT_CAPACITY);
  const platforms = createInstances(boxGeometry, platformMaterial, SIDE_SLOT_CAPACITY);
  const platformLegs = createInstances(boxGeometry, legMaterial, SIDE_SLOT_CAPACITY * 2);
  const clouds = createInstances(
    cloudGeometry,
    cloudMaterial,
    SIDE_SLOT_CAPACITY * CLOUD_LOBES,
  );
  const lights = createInstances(
    boxGeometry,
    glowMaterial,
    SIDE_SLOT_CAPACITY * TOWER_LIGHTS,
  );
  const meshes = [towers, farTowers, tops, spires, platforms, platformLegs, clouds, lights];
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

            // La tour proche reste assez loin de la piste pour ne pas masquer les obstacles.
            const towerX = side * (8.5 + noise(key, 'towerX') * 5);
            const towerWidth = 2.4 + noise(key, 'towerWidth') * 1.8;
            const towerDepth = 2.2 + noise(key, 'towerDepth') * 2.8;
            const towerHeight = 15 + noise(key, 'towerHeight') * 15;
            const towerBase = -9 - noise(key, 'towerBase') * 4;
            const bodyTop = towerBase + towerHeight;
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

            // Un attique et une flèche donnent une silhouette de gratte-ciel.
            const capHeight = 2 + noise(key, 'capHeight') * 2;
            const capWidth = towerWidth * 0.72;
            const capDepth = towerDepth * 0.72;
            addInstance(
              tops,
              frame,
              origin,
              towerX,
              bodyTop + capHeight / 2,
              capWidth,
              capHeight,
              capDepth,
            );
            const spireHeight = 2 + noise(key, 'spireHeight') * 3;
            addInstance(
              spires,
              frame,
              origin,
              towerX,
              bodyTop + capHeight + spireHeight / 2,
              capWidth * 0.45,
              spireHeight,
              capDepth * 0.45,
            );

            // Trois fenêtres lumineuses sur la face tournée vers la piste.
            for (let i = 0; i < TOWER_LIGHTS; i++) {
              addInstance(
                lights,
                frame,
                origin,
                towerX - side * (towerWidth / 2 + 0.05),
                towerBase + towerHeight * (0.22 + i * 0.2),
                0.08,
                0.14,
                towerDepth * 0.72,
              );
            }

            // Une seconde rangée de tours, plus loin, densifie la ville sans encombrer la piste.
            const farX = side * (18 + noise(key, 'farX') * 12);
            const farWidth = 3 + noise(key, 'farWidth') * 3;
            const farDepth = 3 + noise(key, 'farDepth') * 3;
            const farHeight = 20 + noise(key, 'farHeight') * 16;
            const farBase = -12 - noise(key, 'farBase') * 6;
            const farTop = farBase + farHeight;
            addInstance(
              farTowers,
              frame,
              origin,
              farX,
              farBase + farHeight / 2,
              farWidth,
              farHeight,
              farDepth,
            );
            const farCapHeight = 2 + noise(key, 'farCapHeight') * 2;
            addInstance(
              tops,
              frame,
              origin,
              farX,
              farTop + farCapHeight / 2,
              farWidth * 0.7,
              farCapHeight,
              farDepth * 0.7,
            );

            // Une plateforme sur deux piliers fait le lien entre la piste et la ville.
            const platformX = side * (6 + noise(key, 'platformX') * 5);
            const platformWidth = 3 + noise(key, 'platformWidth') * 2;
            const platformDepth = 3 + noise(key, 'platformDepth') * 2;
            const platformY = -2.4 - noise(key, 'platformY') * 2;
            addInstance(
              platforms,
              frame,
              origin,
              platformX,
              platformY,
              platformWidth,
              0.35,
              platformDepth,
            );
            const legHeight = 5 + noise(key, 'legHeight') * 3;
            for (let leg = 0; leg < 2; leg++) {
              const legX = platformX + (leg === 0 ? -1 : 1) * platformWidth * 0.28;
              addInstance(
                platformLegs,
                frame,
                origin,
                legX,
                platformY - 0.18 - legHeight / 2,
                0.32,
                legHeight,
                0.32,
              );
            }

            // Trois lobes forment un nuage large, toujours excentré de la piste.
            const cloudX = side * (12 + noise(key, 'cloudX') * 15);
            const cloudY = noise(key, 'cloudY') * 10;
            const cloudSize = 1.4 + noise(key, 'cloudSize') * 1.8;
            addInstance(
              clouds,
              frame,
              origin,
              cloudX,
              cloudY,
              cloudSize * 1.5,
              cloudSize * 0.65,
              cloudSize * 1.1,
            );
            addInstance(
              clouds,
              frame,
              origin,
              cloudX - cloudSize * 0.9,
              cloudY + cloudSize * 0.12,
              cloudSize * 0.9,
              cloudSize * 0.45,
              cloudSize * 0.8,
            );
            addInstance(
              clouds,
              frame,
              origin,
              cloudX + cloudSize * 0.9,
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
      for (const geometry of [boxGeometry, spireGeometry, cloudGeometry]) geometry.dispose();
      for (const material of [
        towerMaterial,
        farTowerMaterial,
        topMaterial,
        platformMaterial,
        legMaterial,
        cloudMaterial,
        glowMaterial,
      ]) {
        material.dispose();
      }
    },
  };
}
