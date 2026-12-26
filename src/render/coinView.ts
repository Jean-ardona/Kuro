/** Pièces instanciées, qui tournent sur elles-mêmes. */

import { CylinderGeometry, MeshBasicMaterial } from 'three';
import { COLORS, LANE_X, RENDER } from '../game/config';
import { createTrackSample } from '../game/path';
import { addInstance, createInstances } from './view';
import type { View } from './view';

const CAPACITY = 128;

export function createCoinView(): View {
  // Disque debout, face à la balle.
  const geometry = new CylinderGeometry(0.28, 0.28, 0.08, 14).rotateX(Math.PI / 2);
  const material = new MeshBasicMaterial({ color: COLORS.coin });
  const mesh = createInstances(geometry, material, CAPACITY);
  const frame = createTrackSample();
  let time = 0;

  return {
    object: mesh,
    update(game, origin, dt) {
      time += dt;
      // La largeur apparente du disque varie : il a l'air de tourner.
      const spin = Math.max(Math.abs(Math.cos(time * 4)), 0.12);
      mesh.count = 0;
      for (const coin of game.coins) {
        if (coin.s > game.ball.s + RENDER.drawAhead) break;
        if (coin.taken) continue;
        game.path.sample(coin.s, frame);
        addInstance(mesh, frame, origin, LANE_X[coin.lane], 0.55, spin, 1, 1);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
    reset() {
      mesh.count = 0;
    },
    dispose() {
      mesh.dispose();
      geometry.dispose();
      material.dispose();
    },
  };
}
