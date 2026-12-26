/** Obstacles instanciés, une forme et une couleur par type, et éclats de vitre. */

import {
  BoxGeometry,
  CylinderGeometry,
  Group,
  Matrix4,
  MeshBasicMaterial,
  MeshLambertMaterial,
  Quaternion,
  TetrahedronGeometry,
  Vector3,
} from 'three';
import type { InstancedMesh } from 'three';
import { BARRIER_HEIGHT, COLORS, HIGH_BARRIER_HEIGHT, LANE_X, RENDER } from '../game/config';
import { createTrackSample } from '../game/path';
import type { TrackSample } from '../game/path';
import type { Obstacle } from '../game/types';
import { addInstance, createInstances } from './view';
import type { View } from './view';

/** La vitre et l'électricité dépassent largement le plus haut saut. */
const WALL_HEIGHT = 2.8;
const LANE_WIDTH = 1.38;
const CAPACITY = 96;
const SHARDS = 96;
const SHARD_LIFE = 0.8;

export function createObstacleView(): View {
  const box = new BoxGeometry(1, 1, 1);
  const cylinder = new CylinderGeometry(0.5, 0.5, 1, 10);
  const shardGeometry = new TetrahedronGeometry(0.14);
  const lambert = (c: string) => new MeshLambertMaterial({ color: c });
  const materials = {
    pillar: lambert(COLORS.pillar),
    barrier: lambert(COLORS.barrier),
    highBarrier: lambert(COLORS.highBarrier),
    highBarrierPost: lambert(COLORS.highBarrierPost),
    glass: new MeshBasicMaterial({
      color: COLORS.glass,
      transparent: true,
      opacity: 0.45,
      depthWrite: false,
    }),
    glassFrame: new MeshBasicMaterial({ color: COLORS.glassFrame }),
    electric: new MeshBasicMaterial({ color: COLORS.electric }),
    electricPost: lambert(COLORS.electricPost),
  };

  const meshes = {
    pillar: createInstances(cylinder, materials.pillar, CAPACITY),
    barrier: createInstances(box, materials.barrier, CAPACITY),
    highBarrier: createInstances(box, materials.highBarrier, CAPACITY * 2),
    highBarrierPost: createInstances(box, materials.highBarrierPost, CAPACITY * 2),
    glass: createInstances(box, materials.glass, CAPACITY),
    glassFrame: createInstances(box, materials.glassFrame, CAPACITY * 3),
    electric: createInstances(box, materials.electric, CAPACITY * 4),
    electricPost: createInstances(cylinder, materials.electricPost, CAPACITY * 2),
  };
  const shards = createInstances(shardGeometry, materials.glassFrame, SHARDS);
  const all = Object.values(meshes);
  const object = new Group();
  object.add(...all, shards);

  // Voie en cours de pose, partagée avec `add` pour ne rien allouer à chaque image.
  let laneFrame: TrackSample;
  let laneOrigin: Vector3;
  let laneX = 0;

  const add = (mesh: InstancedMesh, dx: number, y: number, sx: number, sy: number, sz: number) =>
    addInstance(mesh, laneFrame, laneOrigin, laneX + dx, y, sx, sy, sz);

  function place(obstacle: Obstacle, frame: TrackSample, origin: Vector3, time: number): void {
    laneFrame = frame;
    laneOrigin = origin;
    for (const lane of obstacle.lanes) {
      laneX = LANE_X[lane];
      const side = LANE_WIDTH / 2 - 0.07;

      switch (obstacle.kind) {
        case 'pillar':
          add(meshes.pillar, 0, 1.1, 0.95, 2.2, 0.95);
          break;
        case 'barrier':
          add(meshes.barrier, 0, BARRIER_HEIGHT / 2, LANE_WIDTH, BARRIER_HEIGHT, 0.25);
          break;
        case 'highBarrier':
          // Deux poteaux et deux lisses : le haut est à la hauteur à franchir.
          add(meshes.highBarrier, 0, HIGH_BARRIER_HEIGHT - 0.17, LANE_WIDTH, 0.34, 0.18);
          add(meshes.highBarrier, 0, HIGH_BARRIER_HEIGHT / 2 - 0.1, LANE_WIDTH, 0.22, 0.14);
          add(meshes.highBarrierPost, -side, HIGH_BARRIER_HEIGHT / 2, 0.12, HIGH_BARRIER_HEIGHT, 0.2);
          add(meshes.highBarrierPost, side, HIGH_BARRIER_HEIGHT / 2, 0.12, HIGH_BARRIER_HEIGHT, 0.2);
          break;
        case 'glass':
          add(meshes.glass, 0, WALL_HEIGHT / 2, LANE_WIDTH - 0.06, WALL_HEIGHT, 0.08);
          add(meshes.glassFrame, 0, WALL_HEIGHT, LANE_WIDTH, 0.09, 0.12);
          add(meshes.glassFrame, -side - 0.04, WALL_HEIGHT / 2, 0.05, WALL_HEIGHT, 0.12);
          add(meshes.glassFrame, side + 0.04, WALL_HEIGHT / 2, 0.05, WALL_HEIGHT, 0.12);
          break;
        case 'electric':
          for (let i = 0; i < 4; i++) {
            // Les barres grésillent.
            const jitter = Math.sin(time * 40 + i * 2.1 + obstacle.id) * 0.05;
            add(meshes.electric, 0, 0.35 + i * 0.7 + jitter, LANE_WIDTH - 0.14, 0.1, 0.1);
          }
          add(meshes.electricPost, -side, WALL_HEIGHT / 2, 0.14, WALL_HEIGHT, 0.14);
          add(meshes.electricPost, side, WALL_HEIGHT / 2, 0.14, WALL_HEIGHT, 0.14);
          break;
      }
    }
  }

  const frame = createTrackSample();
  // Positions monde, en 64 bits pour rester précises loin du départ.
  const shardPosition = new Float64Array(SHARDS * 3);
  const shardVelocity = new Float32Array(SHARDS * 3);
  const shardAge = new Float32Array(SHARDS).fill(SHARD_LIFE);
  const shattered = new Set<number>();
  const matrix = new Matrix4();
  const position = new Vector3();
  const rotation = new Quaternion();
  const axis = new Vector3(1, 1, 0).normalize();
  const one = new Vector3(1, 1, 1);
  let nextShard = 0;
  let time = 0;

  function shatter(obstacle: Obstacle, at: TrackSample, ballX: number, speed: number): void {
    for (let k = 0; k < 32; k++) {
      const i = nextShard++ % SHARDS;
      const across = ballX + ((k % 4) - 1.5) * 0.32;
      shardPosition[i * 3] = at.pos.x + at.right.x * across;
      shardPosition[i * 3 + 1] = at.pos.y + 0.2 + (k % 8) * 0.22;
      shardPosition[i * 3 + 2] = at.pos.z + at.right.z * across;
      const push = speed * (0.6 + 0.5 * Math.random());
      const spread = (Math.random() - 0.5) * 6;
      shardVelocity[i * 3] = at.tangent.x * push + at.right.x * spread;
      shardVelocity[i * 3 + 1] = at.tangent.y * push + Math.random() * 5;
      shardVelocity[i * 3 + 2] = at.tangent.z * push + at.right.z * spread;
      shardAge[i] = 0;
    }
    shattered.add(obstacle.id);
  }

  return {
    object,
    update(game, origin, dt) {
      time += dt;
      for (const mesh of all) mesh.count = 0;
      for (const obstacle of game.obstacles) {
        if (obstacle.s > game.ball.s + RENDER.drawAhead) break;
        game.path.sample(obstacle.s, frame);
        if (obstacle.broken) {
          if (!shattered.has(obstacle.id)) {
            shatter(obstacle, frame, game.ball.x, game.ball.speed);
          }
          continue;
        }
        place(obstacle, frame, origin, time);
      }
      for (const mesh of all) mesh.instanceMatrix.needsUpdate = true;

      shards.count = 0;
      for (let i = 0; i < SHARDS; i++) {
        if (shardAge[i] >= SHARD_LIFE) continue;
        shardAge[i] += dt;
        shardVelocity[i * 3 + 1] -= 20 * dt;
        for (let k = 0; k < 3; k++) shardPosition[i * 3 + k] += shardVelocity[i * 3 + k] * dt;
        position.fromArray(shardPosition, i * 3).sub(origin);
        rotation.setFromAxisAngle(axis, shardAge[i] * 12 + i);
        matrix.compose(position, rotation, one);
        shards.setMatrixAt(shards.count++, matrix);
      }
      shards.instanceMatrix.needsUpdate = true;
    },
    reset() {
      shattered.clear();
      shardAge.fill(SHARD_LIFE);
      for (const mesh of all) mesh.count = 0;
      shards.count = 0;
    },
    dispose() {
      for (const mesh of [...all, shards]) mesh.dispose();
      for (const geometry of [box, cylinder, shardGeometry]) geometry.dispose();
      for (const material of Object.values(materials)) material.dispose();
    },
  };
}
